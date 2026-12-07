import { fixtures, mockEimzo, mockEimzoServer, readMockPkcs7 } from '@imzokit/testing';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  configureImzo,
  defineImzoElements,
  type ImzoKeyPickerElement,
  type ImzoMobileQrElement,
} from '../src/index.ts';

const tick = () => new Promise((r) => setTimeout(r, 0));

beforeAll(() => defineImzoElements());

describe('@imzokit/elements', () => {
  it('shows status, lists keys and signs without innerHTML', async () => {
    document.documentElement.lang = 'en';
    const store = configureImzo({
      desktop: { transport: mockEimzo({ pfx: [fixtures.pfx.valid, fixtures.pfx.expired] }) },
    });
    document.body.replaceChildren();
    document.body.insertAdjacentHTML(
      'beforeend',
      '<imzo-status></imzo-status><imzo-key-picker id="p"></imzo-key-picker><imzo-sign-button for="p" data="Hujjat"></imzo-sign-button>',
    );
    await store.connect();
    await tick();
    const status = document.querySelector('imzo-status');
    expect(status?.shadowRoot?.textContent).toContain('E-IMZO 6.3.7 connected');

    const picker = document.querySelector('imzo-key-picker') as ImzoKeyPickerElement;
    await tick();
    const radios = [...(picker.shadowRoot?.querySelectorAll('input') ?? [])];
    expect(radios).toHaveLength(2);
    expect(radios[1]?.disabled).toBe(true); // expired certificate
    radios[0]?.dispatchEvent(new Event('change'));
    expect(picker.value?.kind).toBe('pfx');

    const button = document.querySelector('imzo-sign-button');
    const signed = new Promise<{ pkcs7: string }>((resolve) =>
      button?.addEventListener('imzo-signed', (e) => resolve((e as CustomEvent).detail)),
    );
    button?.shadowRoot?.querySelector('button')?.click();
    expect(new TextDecoder().decode(readMockPkcs7((await signed).pkcs7).data)).toBe('Hujjat');
  });

  it('renders a QR code as SVG and reports the documentId', async () => {
    const server = mockEimzoServer();
    const store = configureImzo({
      desktop: false,
      mobile: { base: '/frontend/mobile', fetch: server.fetch },
    });
    await store.connect();
    const qr = document.createElement('imzo-mobile-qr') as unknown as ImzoMobileQrElement;
    document.body.append(qr);
    const id = await qr.start();
    expect(id).toMatch(/^DOC/);
    expect(server.requests.some((r) => r.path.endsWith('/status'))).toBe(true);
  });

  it('<imzo-login> signs in with a key and reports the user', async () => {
    document.documentElement.lang = 'uz';
    const server = mockEimzoServer();
    const store = configureImzo({
      desktop: { transport: mockEimzo({ pfx: [fixtures.pfx.expired, fixtures.pfx.valid] }) },
    });
    // The page's backend: /frontend/* goes to the mock e-imzo-server, /api/auth/login answers.
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/frontend/')) return server.fetch(`http://e${url}`, init);
      return Response.json({ user: { name: 'IVANOV IVAN' } });
    }) as typeof fetch;
    try {
      document.body.replaceChildren(document.createElement('imzo-login'));
      await store.connect();
      await store.ensureKeys();
      await tick();
      const root = document.querySelector('imzo-login')?.shadowRoot;
      expect(root?.textContent).toContain('E-IMZO 6.3.7 ulandi');
      // Expired keys are not offered.
      const options = [...(root?.querySelectorAll('option') ?? [])].map((o) => o.textContent);
      expect(options).toEqual(['Ivanov Ivan']);
      const done = new Promise<{ user: { name: string } }>((resolve) =>
        document
          .querySelector('imzo-login')
          ?.addEventListener('imzo-login', (e) => resolve((e as CustomEvent).detail)),
      );
      root?.querySelector('button')?.click();
      expect((await done).user.name).toBe('IVANOV IVAN');
      await tick();
      expect(root?.textContent).toContain('Xush kelibsiz, IVANOV IVAN');
    } finally {
      globalThis.fetch = realFetch;
    }
  });

  it('<imzo-login> explains a missing E-IMZO and still offers the ID-card app', async () => {
    document.documentElement.lang = 'ru';
    const store = configureImzo({ desktop: { transport: mockEimzo({ offline: true }) } });
    document.body.replaceChildren(document.createElement('imzo-login'));
    await store.connect();
    await tick();
    const root = document.querySelector('imzo-login')?.shadowRoot;
    expect(root?.textContent).toContain('E-IMZO на компьютере не найден');
    expect(root?.querySelector('a')?.getAttribute('href')).toBe('https://e-imzo.soliq.uz/download');
    const buttons = [...(root?.querySelectorAll('button') ?? [])].map((b) => b.textContent);
    expect(buttons).toEqual(['Приложение E-IMZO (ID-карта)', 'Проверить снова']);
  });

  it('<imzo-login> shows a readable error when the backend rejects the signature', async () => {
    document.documentElement.lang = 'uz';
    const server = mockEimzoServer();
    const store = configureImzo({
      desktop: { transport: mockEimzo({ pfx: [fixtures.pfx.valid] }) },
    });
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
      String(input).startsWith('/frontend/')
        ? server.fetch(`http://e${String(input)}`, init)
        : Response.json(
            { error: { code: 'X', message: 'revoked' } },
            { status: 401 },
          )) as typeof fetch;
    try {
      const el = document.createElement('imzo-login');
      document.body.replaceChildren(el);
      await store.connect();
      await store.ensureKeys();
      await tick();
      const failed = new Promise((resolve) => el.addEventListener('imzo-error', resolve));
      el.shadowRoot?.querySelector('button')?.click();
      await failed;
      await tick();
      expect(el.shadowRoot?.querySelector('[role="alert"]')?.textContent).toMatch(
        /qabul qilinmadi/,
      );
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
