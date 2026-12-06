import { createImzoServer, type ImzoServer } from './client.ts';
import { DEFAULT_FRONTEND_ROUTES, forward } from './forward.ts';
import { type ApiResult, createImzoHandlers, type ImzoHandlers } from './handlers.ts';
import type { HttpClient } from './http.ts';
import type { Person } from './person.ts';

export interface ImzoAppOptions {
  /** e-imzo-server on your private network, e.g. "http://127.0.0.1:8080". */
  server: string;
  /** Your site's domain, as registered for the API key (e.g. "example.uz"). Sent as `Host`. */
  host: string;
  /** Where the JSON endpoints live. Default `/api`, which is what every ImzoKit frontend calls. */
  apiPrefix?: string;
  /** e-imzo-server routes the browser may reach. Default {@link DEFAULT_FRONTEND_ROUTES}. */
  frontendRoutes?: readonly string[];
  /** Largest request body accepted, in bytes. Default 15 MB (signed documents are Base64). */
  maxBodyBytes?: number;
  /** Per-request timeout to e-imzo-server. Default 15 s. */
  timeoutMs?: number;
  /** Custom HTTP client (tests, special networking). */
  http?: HttpClient;
}

/** One incoming request, already read. Adapters build this from their framework's request. */
export interface ImzoAppRequest {
  method: string;
  /** Path without the query string. */
  path: string;
  body: string | undefined;
  /** The user's IP, forwarded to e-imzo-server as `X-Real-IP`. */
  clientIp: string;
  /** The request's Host header. */
  host: string;
}

/** Which endpoint answered. */
export type ImzoRoute = 'frontend' | 'login' | 'mobileLogin' | 'verify' | 'health';

/** The reply to send. `user` is set after a successful login, so you can start a session. */
export interface ImzoAppResponse {
  route: ImzoRoute;
  status: number;
  /** JSON (API routes) or e-imzo-server's reply (frontend routes), ready to send. */
  body: string;
  headers: Record<string, string>;
  /** The JSON value of `body` for API routes. */
  json?: unknown;
  /** Set when a login succeeded. */
  user?: Person;
}

/** Extra data to send back after a login, from `onLogin`. */
export interface LoginReply {
  /** Merged into the JSON body next to `user` (e.g. `{ token }`). */
  body?: Record<string, unknown>;
  /** Extra response headers (e.g. `Set-Cookie`). */
  headers?: Record<string, string>;
}

export interface ImzoFetchOptions {
  /**
   * How to read the user's IP. Default: the `X-Real-IP` header, then the first
   * `X-Forwarded-For` entry. Only trust those headers behind your own reverse proxy.
   */
  clientIp?: (request: Request) => string;
  /**
   * Called after a successful login, before the reply is sent: create the session here.
   * Throw to refuse the login (the user gets 403).
   */
  onLogin?: (
    user: Person,
    event: { channel: 'desktop' | 'mobile'; request: Request },
  ) => undefined | LoginReply | Promise<undefined | LoginReply>;
}

export interface ImzoApp {
  /**
   * Answer one request. Returns `undefined` when the path is not an ImzoKit route, so your
   * router can carry on.
   */
  handle(request: ImzoAppRequest): Promise<ImzoAppResponse | undefined>;
  /**
   * Fetch API handler for Hono, Next.js, Nuxt/Nitro, SvelteKit, Bun.serve, Deno.serve and
   * Cloudflare Workers. Returns `undefined` for other paths.
   */
  fetch(request: Request, options?: ImzoFetchOptions): Promise<Response | undefined>;
  /** Which ImzoKit route a path belongs to, without doing anything. */
  matches(path: string): ImzoRoute | undefined;
  /** The endpoint logic, if you want to wire routes yourself. */
  readonly handlers: ImzoHandlers;
  /** The typed e-imzo-server client. */
  readonly server: ImzoServer;
}

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

const jsonReply = (
  route: ImzoRoute,
  result: ApiResult<unknown> | { status: number; body: unknown },
) => {
  const response: ImzoAppResponse = {
    route,
    status: result.status,
    body: JSON.stringify(result.body),
    headers: { ...JSON_HEADERS },
    json: result.body,
  };
  const user = (result.body as { user?: Person } | undefined)?.user;
  if (result.status === 200 && user) response.user = user;
  return response;
};

const methodNotAllowed = (route: ImzoRoute, allow: string): ImzoAppResponse => ({
  ...jsonReply(route, {
    status: 405,
    body: { error: { code: 'METHOD_NOT_ALLOWED', message: `Use ${allow}` } },
  }),
  headers: { ...JSON_HEADERS, allow },
});

const parseJson = (text: string | undefined): unknown => {
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const byteLength = (text: string) => new TextEncoder().encode(text).length;

/**
 * Every E-IMZO endpoint your site needs, in one object: the `/frontend/*` proxy and the
 * `/api/auth/login`, `/api/auth/mobile`, `/api/documents/verify` and `/api/health` routes that
 * the ImzoKit frontends call. Use `@imzokit/server/express` for Express, or `app.fetch` anywhere
 * the Fetch API is available.
 *
 * @example Hono
 * const imzo = createImzoApp({ server: 'http://127.0.0.1:8080', host: 'example.uz' });
 * app.all('*', async (c, next) => (await imzo.fetch(c.req.raw)) ?? next());
 */
export function createImzoApp(options: ImzoAppOptions): ImzoApp {
  const server = createImzoServer({
    baseUrl: options.server,
    host: options.host,
    ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
    ...(options.http ? { http: options.http } : {}),
  });
  const handlers = createImzoHandlers(server);
  const prefix = (options.apiPrefix ?? '/api').replace(/\/$/, '');
  const maxBody = options.maxBodyBytes ?? 15 * 1024 * 1024;
  const routes = options.frontendRoutes ?? DEFAULT_FRONTEND_ROUTES;

  const api: Record<string, { route: ImzoRoute; method: 'GET' | 'POST' }> = {
    [`${prefix}/auth/login`]: { route: 'login', method: 'POST' },
    [`${prefix}/auth/mobile`]: { route: 'mobileLogin', method: 'POST' },
    [`${prefix}/documents/verify`]: { route: 'verify', method: 'POST' },
    [`${prefix}/health`]: { route: 'health', method: 'GET' },
  };

  const matches = (path: string): ImzoRoute | undefined => {
    if (path.includes('/frontend/')) {
      return routes.some((r) => path === r || path.endsWith(r)) ? 'frontend' : undefined;
    }
    return api[path]?.route;
  };

  const handle = async (request: ImzoAppRequest): Promise<ImzoAppResponse | undefined> => {
    const method = request.method.toUpperCase();
    const ctx = { userIp: request.clientIp };
    const route = matches(request.path);
    if (!route) return undefined;

    if (route === 'frontend') {
      const out = await forward(
        { ...request, method },
        {
          upstream: options.server,
          host: options.host,
          routes,
          ...(options.http ? { http: options.http } : {}),
          ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
        },
      );
      return { route: 'frontend', ...out };
    }

    const match = api[request.path];
    if (!match) return undefined;
    if (method !== match.method) return methodNotAllowed(match.route, match.method);
    if (request.body && byteLength(request.body) > maxBody) {
      return jsonReply(match.route, {
        status: 413,
        body: { error: { code: 'TOO_LARGE', message: `The body is larger than ${maxBody} bytes` } },
      });
    }

    switch (match.route) {
      case 'login':
        return jsonReply('login', await handlers.login(request.body, ctx));
      case 'health':
        return jsonReply('health', await handlers.health());
      default: {
        const input = parseJson(request.body);
        if (input === undefined) {
          return jsonReply(match.route, {
            status: 400,
            body: { error: { code: 'BAD_REQUEST', message: 'Send a JSON body' } },
          });
        }
        return match.route === 'mobileLogin'
          ? jsonReply('mobileLogin', await handlers.mobileLogin(input, ctx))
          : jsonReply('verify', await handlers.verifyDocument(input, ctx));
      }
    }
  };

  const fetch = async (
    request: Request,
    fetchOptions: ImzoFetchOptions = {},
  ): Promise<Response | undefined> => {
    const url = new URL(request.url);
    if (!matches(url.pathname)) return undefined;
    const method = request.method.toUpperCase();
    const result = await handle({
      method,
      path: url.pathname,
      body: method === 'POST' ? await request.clone().text() : undefined,
      clientIp: (fetchOptions.clientIp ?? defaultClientIp)(request),
      host: request.headers.get('host') ?? url.host,
    });
    if (!result) return undefined;
    if (result.user && fetchOptions.onLogin) {
      let reply: LoginReply | undefined;
      try {
        reply = await fetchOptions.onLogin(result.user, {
          channel: result.route === 'mobileLogin' ? 'mobile' : 'desktop',
          request,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Login refused';
        return Response.json({ error: { code: 'FORBIDDEN', message } }, { status: 403 });
      }
      const body = { ...(result.json as object), ...reply?.body };
      return new Response(JSON.stringify(body), {
        status: result.status,
        headers: { ...result.headers, ...reply?.headers },
      });
    }
    return new Response(result.body, { status: result.status, headers: result.headers });
  };

  return { handle, fetch, matches, handlers, server };
}

const defaultClientIp = (request: Request): string =>
  request.headers.get('x-real-ip') ??
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
  '';
