import { isImzoError } from '@imzokit/protocol';
import { fixtures, mockEimzo, readMockPkcs7 } from '@imzokit/testing';
import { describe, expect, it } from 'vitest';
import {
  connectDesktop,
  createKeyRef,
  type KeyRef,
  KeyRing,
  keyRefId,
  keyRefLabel,
  probeDesktop,
  versionAtLeast,
} from '../src/index.ts';

const withKeys = () =>
  mockEimzo({
    pfx: [fixtures.pfx.valid, fixtures.pfx.expired],
    readers: [{ name: 'ACS ACR38U' }],
    ckcDevices: [{ id: 1 }],
  });

describe('connectDesktop', () => {
  it('reads the version and live apidoc, and skips API-KEY on v6', async () => {
    const eimzo = withKeys();
    const client = await connectDesktop({ transport: eimzo });
    expect(client.version.text).toBe('6.3.7');
    expect(client.has('ckc', 'list_ckc')).toBe(true);
    expect(client.has('ftjc')).toBe(false);
    expect(eimzo.calls.map((c) => c.name)).toEqual(['version', 'apidoc']);
  });

  it('sends API-KEYs (dev keys plus yours) to E-IMZO older than v6', async () => {
    const eimzo = mockEimzo({ version: '4.86.0' });
    await connectDesktop({ transport: eimzo, apiKeys: { 'example.uz': 'KEY' } });
    const apikey = eimzo.calls.find((c) => c.name === 'apikey');
    expect(apikey?.arguments).toContain('example.uz');
    expect(apikey?.arguments).toContain('localhost');
  });

  it('maps failures to UI states', async () => {
    expect((await probeDesktop({ transport: mockEimzo({ offline: true }) })).status).toBe(
      'not-installed',
    );
    expect(
      (await probeDesktop({ transport: mockEimzo({ version: '4.86.0', rejectApiKey: true }) }))
        .status,
    ).toBe('api-key-rejected');
    expect((await probeDesktop({ transport: mockEimzo(), minVersion: '7.0' })).status).toBe(
      'outdated',
    );
    expect((await probeDesktop({ transport: mockEimzo() })).status).toBe('ready');
  });

  it('compares E-IMZO 4.x style versions numerically', () => {
    const v = { major: 4, minor: 86, patch: 0, edition: undefined, text: '4.86.0' };
    expect(versionAtLeast(v, '4.12')).toBe(true);
    expect(versionAtLeast(v, '4.86')).toBe(true);
    expect(versionAtLeast(v, '6')).toBe(false);
  });
});

describe('KeyStore', () => {
  it('lists every store in parallel and parses certificates', async () => {
    const client = await connectDesktop({ transport: withKeys() });
    const keys = await client.keys.all();
    expect(keys.map((k) => k.kind)).toEqual(['pfx', 'pfx', 'idcard', 'ckc']);
    expect(keys.map(keyRefLabel)).toEqual([
      'Ivanov Ivan',
      'Petrov Petr',
      'ID-karta',
      'USB token (CKC)',
    ]);
  });

  it('gives one flat key object with the same field names as the backend Person', async () => {
    const client = await connectDesktop({ transport: withKeys() });
    const [first] = await client.keys.all();
    expect(JSON.parse(JSON.stringify(first))).toEqual({
      id: 'pfx:7700001',
      kind: 'pfx',
      label: 'Ivanov Ivan',
      name: 'IVANOV IVAN',
      pinfl: '30000000000000',
      tin: '400000000',
      serialNumber: '7700001',
      validFrom: '2025-12-31T19:00:00.000Z',
      validTo: '2028-01-01T18:59:59.000Z',
      expired: false,
      hardware: false,
      locations: ['C:\\DSKEYS\\DS3000000000000_valid.pfx'],
    });
    expect(Object.isFrozen(first)).toBe(true);
  });

  it('separates the person TIN from the organisation TIN', async () => {
    const client = await connectDesktop({
      transport: mockEimzo({ pfx: [fixtures.pfx.organisation] }),
    });
    const [org] = await client.keys.all({ kinds: ['pfx'] });
    expect(org).toMatchObject({
      name: 'SIDOROV SIDOR',
      tin: '400000002',
      organization: 'ooo "imzo, test"',
      organizationTin: '301234567',
      title: 'director',
    });
  });

  it('lists a key copied to several disks once, with every location', async () => {
    const copy = { ...fixtures.pfx.valid, disk: 'E:\\' };
    const client = await connectDesktop({
      transport: mockEimzo({ pfx: [fixtures.pfx.valid, copy, fixtures.pfx.expired] }),
    });
    const keys = await client.keys.all({ kinds: ['pfx'] });
    expect(keys.map((k) => k.label)).toEqual(['Ivanov Ivan', 'Petrov Petr']);
    expect(keys[0]?.locations).toEqual([
      'C:\\DSKEYS\\DS3000000000000_valid.pfx',
      'E:\\DSKEYS\\DS3000000000000_valid.pfx',
    ]);
    expect(keys[1]?.expired).toBe(true);
    // The first copy is the one E-IMZO loads.
    await (await client.ring.get(keys[0] as KeyRef)).sign('x');
  });

  it('keeps the 0.2 fields readable but out of JSON', async () => {
    const client = await connectDesktop({ transport: withKeys() });
    const [first] = await client.keys.all();
    expect(first?.cert?.pinfl).toBe('30000000000000');
    expect(first?.fileName).toBe('DS3000000000000_valid');
    expect(Object.keys(first ?? {})).not.toContain('cert');
  });

  it('refuses objects that did not come from the key list', async () => {
    const client = await connectDesktop({ transport: withKeys() });
    await expect(client.keys.load({ id: 'pfx:1', kind: 'pfx' } as KeyRef)).rejects.toThrow(
      /did not come from ImzoKit/,
    );
  });

  it('skips a failing store and reports it', async () => {
    const eimzo = mockEimzo({
      pfx: [fixtures.pfx.valid],
      handlers: { 'idcard.list_readers': () => ({ success: false, reason: 'PC/SC unavailable' }) },
    });
    const client = await connectDesktop({ transport: eimzo });
    const failed: string[] = [];
    const keys = await client.keys.all({ onSourceError: (kind) => failed.push(kind) });
    expect(keys).toHaveLength(1);
    expect(failed).toEqual(['idcard']);
  });

  it('signs with a PFX key: bytes in, Base64 handled, key unloaded on dispose', async () => {
    const eimzo = withKeys();
    const client = await connectDesktop({ transport: eimzo });
    const [pfx] = await client.keys.all({ kinds: ['pfx'] });
    if (!pfx) throw new Error('no key');
    {
      await using key = await client.keys.load(pfx);
      const result = await key.sign('Salom, E-IMZO!', { detached: true });
      const signed = readMockPkcs7(result.pkcs7);
      expect(new TextDecoder().decode(signed.data)).toBe('Salom, E-IMZO!');
      expect(signed.detached).toBe(true);
      expect(eimzo.loadedKeys.size).toBe(1);
    }
    expect(eimzo.loadedKeys.size).toBe(0);
  });

  it('signs with hardware keys by their literal signer id', async () => {
    const client = await connectDesktop({ transport: withKeys() });
    const card = (await client.keys.all({ kinds: ['idcard'] }))[0];
    if (!card) throw new Error('no card');
    const key = await client.keys.load(card);
    expect(key.signerId).toBe('idcard');
    expect(readMockPkcs7((await key.sign(new Uint8Array([1, 2, 3]))).pkcs7).signerId).toBe(
      'idcard',
    );
  });

  it('refuses UZGUARD signing, which E-IMZO does not document', async () => {
    const client = await connectDesktop({ transport: mockEimzo({ uzgrdTokens: [{}] }) });
    const [token] = await client.keys.all({ kinds: ['uzgrd'] });
    if (!token) throw new Error('no token');
    await expect(client.keys.load(token)).rejects.toSatisfy((e) =>
      isImzoError(e, 'PLUGIN_UNAVAILABLE'),
    );
  });

  it('turns success:false into EIMZO_FAILED with the original reason', async () => {
    const client = await connectDesktop({ transport: withKeys() });
    const ghost = { ...fixtures.pfx.valid, name: 'missing' };
    const ref = createKeyRef({ kind: 'pfx', ...ghost, cert: { cn: '', fields: {} } });
    await expect(client.keys.load(ref)).rejects.toSatisfy(
      (e) => isImzoError(e, 'EIMZO_FAILED') && e.reason === 'Key not found',
    );
  });
});

describe('KeyRing', () => {
  it('loads each key once, shares concurrent loads, and unloads on clear', async () => {
    const eimzo = withKeys();
    const client = await connectDesktop({ transport: eimzo });
    const [pfx] = await client.keys.all({ kinds: ['pfx'] });
    if (!pfx) throw new Error('no key');
    const [a, b] = await Promise.all([client.ring.get(pfx), client.ring.get(pfx)]);
    expect(a).toBe(b);
    expect(eimzo.calls.filter((c) => c.name === 'load_key')).toHaveLength(1);
    expect(keyRefId(pfx)).toBe('pfx:7700001');
    await client.ring.clear();
    expect(eimzo.loadedKeys.size).toBe(0);
    expect(client.ring.size).toBe(0);
  });

  it('loads a key again after E-IMZO forgets its id (24 h)', async () => {
    const eimzo = withKeys();
    const client = await connectDesktop({ transport: eimzo });
    let now = 0;
    const ring = new KeyRing(client.keys, { now: () => now, disposeOnPageHide: false });
    const [pfx] = await client.keys.all({ kinds: ['pfx'] });
    if (!pfx) throw new Error('no key');
    const first = await ring.get(pfx);
    now += 22 * 3600_000;
    expect(await ring.get(pfx)).toBe(first);
    now += 2 * 3600_000;
    const second = await ring.get(pfx);
    expect(second).not.toBe(first);
    expect(eimzo.calls.filter((c) => c.name === 'load_key')).toHaveLength(2);
    await second.sign('still works');
  });
});
