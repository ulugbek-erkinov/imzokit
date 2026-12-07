import type { IncomingMessage, ServerResponse } from 'node:http';
import { createImzoApp, type ImzoApp, type ImzoAppOptions } from './app.ts';
import { forward, type ProxyOptions } from './forward.ts';
import type { Person } from './person.ts';

export { DEFAULT_FRONTEND_ROUTES, type ProxyOptions } from './forward.ts';
export type { Person } from './person.ts';

type Next = (error?: unknown) => void;
type Req = IncomingMessage & { ip?: string; body?: unknown; path?: string };

export interface ImzokitExpressOptions<
  R extends Req = Req,
  S extends ServerResponse = ServerResponse,
> extends ImzoAppOptions {
  /**
   * Called after a successful login, before the reply is sent: create the session here
   * (`req.session.user = user`). Return an object to add fields to the JSON reply. Throw to
   * refuse the login (the user gets 403).
   */
  onLogin?: (
    user: Person,
    req: R,
    res: S,
    channel: 'desktop' | 'mobile',
  ) => undefined | Record<string, unknown> | Promise<undefined | Record<string, unknown>>;
}

/**
 * Every E-IMZO route in one line: the `/frontend/*` proxy, `POST /api/auth/login`,
 * `POST /api/auth/mobile`, `POST /api/documents/verify` and `GET /api/health`.
 * Works with or without body parsers, and passes other paths to `next()`.
 *
 * @example
 * app.use(imzokit({
 *   server: 'http://127.0.0.1:8080',
 *   host: 'example.uz',
 *   onLogin: (user, req) => { req.session.user = user },
 * }));
 */
export function imzokit<R extends Req = Req, S extends ServerResponse = ServerResponse>(
  options: ImzokitExpressOptions<R, S>,
): ((req: R, res: S, next: Next) => void) & { app: ImzoApp } {
  const app = createImzoApp(options);
  const limit = options.maxBodyBytes ?? 15 * 1024 * 1024;
  const serve = async (req: R, res: S, next: Next): Promise<void> => {
    const path = (req.path ?? req.url ?? '').split('?')[0] ?? '';
    // Unrelated requests go straight on, before any body is read.
    if (!app.matches(path)) return next();
    const method = (req.method ?? 'GET').toUpperCase();
    let body: string | undefined;
    if (method === 'POST') {
      try {
        body = path.includes('/frontend/') ? await readBody(req) : await readApiBody(req, limit);
      } catch (error) {
        if (!(error instanceof BodyTooLarge)) return next(error);
        res
          .writeHead(413, { 'content-type': 'application/json; charset=utf-8' })
          .end(JSON.stringify({ error: { code: 'TOO_LARGE', message: error.message } }));
        return;
      }
    }
    const result = await app.handle({
      method,
      path,
      body,
      clientIp: req.ip ?? req.socket.remoteAddress ?? '',
      host: req.headers.host ?? '',
    });
    if (!result) return next();
    if (!result.user || !options.onLogin) {
      res.writeHead(result.status, result.headers).end(result.body);
      return;
    }
    let extra: Record<string, unknown> | undefined;
    try {
      extra = await options.onLogin(
        result.user,
        req,
        res,
        result.route === 'mobileLogin' ? 'mobile' : 'desktop',
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Login refused';
      res
        .writeHead(403, result.headers)
        .end(JSON.stringify({ error: { code: 'FORBIDDEN', message } }));
      return;
    }
    if (res.headersSent) return;
    res
      .writeHead(result.status, result.headers)
      .end(JSON.stringify({ ...(result.json as object), ...extra }));
  };

  const middleware = (req: R, res: S, next: Next): void => {
    serve(req, res, next).then(undefined, (error: unknown) => {
      if (!res.headersSent) res.writeHead(500).end();
      console.error('[@imzokit/server]', error);
    });
  };
  return Object.assign(middleware, { app });
}

class BodyTooLarge extends Error {}

/** API bodies: text (PKCS#7) or JSON, whether or not express.text()/express.json() ran first. */
const readApiBody = async (req: Req, limit: number): Promise<string> => {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
    return JSON.stringify(req.body);
  }
  if (req.readableEnded) return '';
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new BodyTooLarge(`The body is larger than ${limit} bytes`);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
};

const readBody = async (req: Req): Promise<string> => {
  // Express body parsers may have consumed the stream already.
  if (typeof req.body === 'string') return req.body;
  if (req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
    return new URLSearchParams(req.body as Record<string, string>).toString();
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString('utf8');
};

/**
 * Express / Connect middleware (also works with Fastify via @fastify/express and NestJS).
 * Requests for other paths go to `next()`.
 *
 * @example
 * app.use(imzoFrontendProxy({ upstream: 'http://e-imzo-server:8080' }));
 */
export function imzoFrontendProxy(
  options: ProxyOptions,
): (req: Req, res: ServerResponse, next: Next) => void {
  return (req, res, next) => {
    const path = (req.path ?? req.url ?? '').split('?')[0] ?? '';
    if (!path.includes('/frontend/')) return next();
    void handle(req, res, next, path, options);
  };
}

async function handle(
  req: Req,
  res: ServerResponse,
  next: Next,
  path: string,
  options: ProxyOptions,
): Promise<void> {
  try {
    const body = req.method === 'POST' ? await readBody(req) : undefined;
    const out = await forward(
      {
        method: req.method ?? 'GET',
        path,
        body,
        clientIp: req.ip ?? req.socket.remoteAddress ?? '',
        host: req.headers.host ?? '',
      },
      options,
    );
    if (out.status === 404) {
      next();
      return;
    }
    res.writeHead(out.status, out.headers).end(out.body);
  } catch (error) {
    next(error);
  }
}
