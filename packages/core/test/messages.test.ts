import { toBase64, utf8 } from '@imzokit/gost';
import { mockPkcs7 } from '@imzokit/testing';
import { describe, expect, it } from 'vitest';
import {
  describeError,
  describeStatus,
  EIMZO_DOWNLOAD_URL,
  ImzoError,
  verifyDocument,
} from '../src/index.ts';

const base = { status: 'ready', version: undefined } as const;
const http = (httpStatus: number) => new ImzoError('SERVER_STATUS', 'x', { httpStatus });

describe('describeStatus', () => {
  it('says what to do, in Uzbek by default', () => {
    expect(
      describeStatus({ ...base, status: 'connecting', channel: undefined, desktop: 'unknown' })
        .text,
    ).toBe('E-IMZO bilan ulanmoqda…');
    expect(
      describeStatus({ ...base, channel: 'desktop', desktop: 'ready', version: '6.3.7' }),
    ).toEqual({ text: 'E-IMZO 6.3.7 ulandi', tone: 'ok' });
    const missing = describeStatus({
      status: 'unavailable',
      channel: undefined,
      desktop: 'not-installed',
      version: undefined,
    });
    expect(missing.tone).toBe('warning');
    expect(missing.action?.href).toBe(EIMZO_DOWNLOAD_URL);
  });

  it('on a computer without E-IMZO, links the download and offers the phone', () => {
    const s = describeStatus({ ...base, channel: 'mobile', desktop: 'not-installed' });
    expect(s.text).toMatch(/Kompyuterda E-IMZO topilmadi/);
    expect(s.action?.href).toBe(EIMZO_DOWNLOAD_URL);
    // A phone skips desktop and just uses the app.
    expect(describeStatus({ ...base, channel: 'mobile', desktop: 'skipped' }).text).toBe(
      'ID-karta orqali telefonda imzolang',
    );
  });

  it('keeps the ID-card option visible when desktop E-IMZO is blocked', () => {
    const s = describeStatus({ ...base, channel: 'mobile', desktop: 'permission-denied' }, 'ru');
    expect(s.text).toContain('Local network');
    expect(s.text).toContain('ID-картой');
  });
});

describe('describeError', () => {
  it('maps backend replies by HTTP status', () => {
    expect(describeError(http(401))).toMatch(/qabul qilinmadi/);
    expect(describeError(http(429), 'en')).toMatch(/Too many/);
    expect(describeError(http(503), 'ru')).toMatch(/временно/);
  });

  it('never calls an outage an invalid signature', () => {
    expect(describeError(new ImzoError('SERVER_STATUS', 'VPN', { status: -1 }))).toMatch(
      /vaqtincha/,
    );
  });

  it('wraps anything thrown', () => {
    expect(describeError(new TypeError('fetch failed'))).toMatch(/aloqa/);
  });
});

describe('verifyDocument', () => {
  it('sends Base64 JSON and returns the signers', async () => {
    let sent: unknown;
    const fetch = (async (_: RequestInfo | URL, init?: RequestInit) => {
      sent = JSON.parse(String(init?.body));
      return Response.json({ pkcs7: 'stamped', signers: [{ name: 'IVANOV IVAN' }] });
    }) as typeof globalThis.fetch;
    const signed = mockPkcs7('k', toBase64(utf8('doc')), false);
    const result = await verifyDocument('doc', signed, { fetch });
    expect(sent).toEqual({ document: toBase64(utf8('doc')), pkcs7: signed });
    expect(result.signers[0]?.name).toBe('IVANOV IVAN');
  });

  it('keeps DOCUMENT_MISMATCH and the HTTP status', async () => {
    const fetch = (async () =>
      Response.json(
        { error: { code: 'DOCUMENT_MISMATCH', message: 'other' } },
        { status: 400 },
      )) as typeof globalThis.fetch;
    await expect(verifyDocument('doc', 'p', { fetch })).rejects.toMatchObject({
      code: 'DOCUMENT_MISMATCH',
      httpStatus: 400,
    });
  });
});
