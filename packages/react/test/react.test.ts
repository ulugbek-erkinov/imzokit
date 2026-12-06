import { fixtures, mockEimzo, readMockPkcs7 } from '@imzokit/testing';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode, StrictMode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createImzo, ImzoProvider, useImzo, useKeys, useLogin, useSign } from '../src/index.ts';

afterEach(cleanup);

const setup = () => {
  const eimzo = mockEimzo({ pfx: [fixtures.pfx.valid] });
  const store = createImzo({ desktop: { transport: eimzo } });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(ImzoProvider, { store }, children);
  return { eimzo, store, wrapper };
};

describe('@imzokit/react', () => {
  it('connects on mount and exposes the snapshot', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useImzo(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current).toMatchObject({ channel: 'desktop', version: '6.3.7' });
  });

  it('loads keys once desktop is ready and signs with useSign', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => ({ keys: useKeys(), sign: useSign() }), { wrapper });
    await waitFor(() => expect(result.current.keys.keys).toHaveLength(1));
    const key = result.current.keys.keys[0];
    if (!key) throw new Error('no key');
    await act(() => result.current.sign.run(key, 'hello'));
    expect(result.current.sign.pending).toBe(false);
    const signed = result.current.sign.result?.pkcs7;
    expect(signed && new TextDecoder().decode(readMockPkcs7(signed).data)).toBe('hello');
  });

  it('StrictMode and many useKeys() callers still ask E-IMZO once', async () => {
    const { eimzo, store } = setup();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(StrictMode, null, createElement(ImzoProvider, { store }, children));
    const { result } = renderHook(() => [useKeys(), useKeys(), useKeys()], { wrapper });
    await waitFor(() => expect(result.current[0]?.keys).toHaveLength(1));
    const count = (name: string) =>
      eimzo.calls.filter((c) => c.name === name && (c.plugin ?? 'pfx') === 'pfx').length;
    expect(eimzo.calls.filter((c) => c.name === 'version')).toHaveLength(1);
    expect(count('list_all_certificates')).toBe(1);
  });

  it('types the login result as { user: Person } by default', () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useLogin(), { wrapper });
    const name: string | undefined = result.current.result?.user.name;
    expect(name).toBeUndefined();
  });

  it('throws a helpful error outside the provider', () => {
    expect(() => renderHook(() => useImzo())).toThrow(/ImzoProvider/);
  });
});

describe('useLogin', () => {
  it('signs the challenge and returns the backend reply', async () => {
    const { wrapper } = setup();
    const fetch = (async (input: RequestInfo | URL, init?: RequestInit) =>
      String(input) === '/frontend/challenge'
        ? Response.json({ status: 1, challenge: 'abc' })
        : Response.json({
            user: { signed: new TextDecoder().decode(readMockPkcs7(String(init?.body)).data) },
          })) as typeof globalThis.fetch;
    const { result } = renderHook(() => ({ keys: useKeys(), login: useLogin({ fetch }) }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.keys.keys).toHaveLength(1));
    const key = result.current.keys.keys[0];
    if (!key) throw new Error('no key');
    await act(() => result.current.login.run(key));
    expect(result.current.login).toMatchObject({
      pending: false,
      error: undefined,
      result: { user: { signed: 'abc' } },
    });
  });
});
