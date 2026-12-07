import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { toBase64, utf8 } from '@imzokit/gost';
import { mockEimzoServer, mockPkcs7 } from '@imzokit/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { imzokit } from '../src/express.ts';
import { createImzoApp, type HttpClient } from '../src/index.ts';

const via = (options: Parameters<typeof mockEimzoServer>[0] = {}): HttpClient => {
  const mock = mockEimzoServer(options);
  return async (r) => {
    const res = await mock.fetch(r.url, { method: r.method, body: r.body ?? null });
    return { status: res.status, text: await res.text() };
  };
};

const doc = toBase64(utf8('contract'));
const signed = mockPkcs7('pfx-key-1', doc, false);
const base = { server: 'http://e', host: 'example.uz' };

describe('createImzoApp().fetch', () => {
  const app = createImzoApp({ ...base, http: via() });
  const call = (path: string, init?: RequestInit) =>
    app.fetch(new Request(`http://x${path}`, init));

  it('serves every route of the contract', async () => {
    const challenge = await call('/frontend/challenge');
    expect(challenge?.status).toBe(200);
    expect(challenge?.headers.get('cache-control')).toBe('no-store');

    const login = await call('/api/auth/login', { method: 'POST', body: signed });
    expect(await login?.json()).toMatchObject({ user: { name: 'IVANOV IVAN' } });

    const mobile = await call('/api/auth/mobile', {
      method: 'POST',
      body: JSON.stringify({ documentId: 'DOC1' }),
    });
    expect(mobile?.status).toBe(200);

    const verify = await call('/api/documents/verify', {
      method: 'POST',
      body: JSON.stringify({ document: doc, pkcs7: signed }),
    });
    expect(await verify?.json()).toMatchObject({ signers: [{ serialNumber: '7700001' }] });

    expect((await call('/api/health'))?.status).toBe(200);
  });

  it('returns undefined for other paths, so your router carries on', async () => {
    expect(await call('/')).toBeUndefined();
    expect(await call('/api/users')).toBeUndefined();
    expect(await call('/frontend/backend/auth')).toBeUndefined();
    expect(await call('/backend/auth', { method: 'POST', body: 'x' })).toBeUndefined();
  });

  it('answers 405 for the wrong method and 400 for broken JSON', async () => {
    expect((await call('/api/auth/login'))?.status).toBe(405);
    const broken = await call('/api/auth/mobile', { method: 'POST', body: '{' });
    expect(broken?.status).toBe(400);
  });

  it('respects apiPrefix', async () => {
    const prefixed = createImzoApp({ ...base, http: via(), apiPrefix: '/v1/eimzo' });
    const r = await prefixed.fetch(
      new Request('http://x/v1/eimzo/auth/login', { method: 'POST', body: signed }),
    );
    expect(r?.status).toBe(200);
  });

  it('rejects bodies over maxBodyBytes', async () => {
    const small = createImzoApp({ ...base, http: via(), maxBodyBytes: 10 });
    const r = await small.fetch(
      new Request('http://x/api/auth/login', { method: 'POST', body: signed }),
    );
    expect(r?.status).toBe(413);
  });

  it('onLogin can add fields and headers, or refuse the login', async () => {
    const ok = await app.fetch(
      new Request('http://x/api/auth/login', { method: 'POST', body: signed }),
      {
        onLogin: (user, { channel }) => ({
          body: { token: `t-${user.pinfl}`, channel },
          headers: { 'set-cookie': 'sid=1' },
        }),
      },
    );
    expect(ok?.headers.get('set-cookie')).toBe('sid=1');
    expect(await ok?.json()).toMatchObject({ token: 't-30000000000000', channel: 'desktop' });

    const refused = await app.fetch(
      new Request('http://x/api/auth/login', { method: 'POST', body: signed }),
      {
        onLogin: () => {
          throw new Error('Not an employee');
        },
      },
    );
    expect(refused?.status).toBe(403);
    expect(await refused?.json()).toMatchObject({ error: { message: 'Not an employee' } });
  });

  it('does not call onLogin when the signature is rejected', async () => {
    const strict = createImzoApp({ ...base, http: via({ statuses: { '/backend/auth': -10 } }) });
    let called = false;
    const r = await strict.fetch(
      new Request('http://x/api/auth/login', { method: 'POST', body: signed }),
      {
        onLogin: () => {
          called = true;
          return undefined;
        },
      },
    );
    expect(r?.status).toBe(401);
    expect(called).toBe(false);
  });
});

describe('imzokit() Express middleware', () => {
  let server: Server | undefined;
  afterEach(() => server?.close());

  /** A tiny Connect-style host, so the test needs no Express dependency. */
  const start = async (
    middleware: (req: IncomingMessage, res: ServerResponse, next: () => void) => void,
    before?: (req: IncomingMessage & { body?: unknown }) => Promise<void>,
  ) => {
    server = createServer(async (req, res) => {
      await before?.(req);
      middleware(req, res, () => res.writeHead(418).end('next'));
    });
    await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    return (path: string, init?: RequestInit) => fetch(`http://127.0.0.1:${port}${path}`, init);
  };

  it('mounts every route and passes other paths to next()', async () => {
    const call = await start(imzokit({ ...base, http: via() }));
    expect((await call('/frontend/challenge')).status).toBe(200);
    expect((await call('/api/auth/login', { method: 'POST', body: signed })).status).toBe(200);
    expect((await call('/api/health')).status).toBe(200);
    expect((await call('/about')).status).toBe(418);
  });

  it('works after express.json() already parsed the body', async () => {
    const call = await start(imzokit({ ...base, http: via() }), async (req) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const text = Buffer.concat(chunks).toString();
      if (req.headers['content-type']?.includes('json')) req.body = JSON.parse(text);
      else req.body = text;
    });
    const r = await call('/api/auth/mobile', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ documentId: 'DOC1' }),
    });
    expect(r.status).toBe(200);
    const login = await call('/api/auth/login', { method: 'POST', body: signed });
    expect(login.status).toBe(200);
  });

  it('onLogin gets req and res and can extend the reply', async () => {
    const seen: string[] = [];
    const call = await start(
      imzokit({
        ...base,
        http: via(),
        onLogin: (user, _req, res, channel) => {
          seen.push(`${user.name}/${channel}`);
          res.setHeader('set-cookie', 'sid=abc');
          return { redirect: '/cabinet' };
        },
      }),
    );
    const r = await call('/api/auth/login', { method: 'POST', body: signed });
    expect(r.headers.get('set-cookie')).toBe('sid=abc');
    expect(await r.json()).toMatchObject({ user: { name: 'IVANOV IVAN' }, redirect: '/cabinet' });
    expect(seen).toEqual(['IVANOV IVAN/desktop']);
  });

  it('answers 413 for oversized streamed bodies', async () => {
    const call = await start(imzokit({ ...base, http: via(), maxBodyBytes: 10 }));
    const r = await call('/api/auth/login', { method: 'POST', body: signed });
    expect(r.status).toBe(413);
  });
});
