import { createImzoApp } from '@imzokit/server';
import { type Context, Hono } from 'hono';

export interface AppOptions {
  /** e-imzo-server on your private network. */
  upstream: string;
  /** Your site's domain, as registered for your E-IMZO API key. */
  host: string;
  /** How to read the client IP on your runtime (getConnInfo, CF-Connecting-IP, X-Real-IP...). */
  clientIp: (c: Context) => string;
}

/** The runtime-neutral app: the same code runs on Node, Bun, Deno and Cloudflare Workers. */
export function createApp({ upstream, host, clientIp }: AppOptions): Hono {
  const imzo = createImzoApp({ server: upstream, host });

  // Every E-IMZO route (/frontend/* proxy and /api/*) in one handler; other paths go on.
  return new Hono().all('*', async (c, next) => {
    const response = await imzo.fetch(c.req.raw, {
      clientIp: () => clientIp(c),
      onLogin: (user) => {
        // Create your session here (e.g. setSignedCookie), or return { body, headers }.
        console.log(`Signed in: ${user.name}`);
        return undefined;
      },
    });
    return response ?? next();
  });
}
