import { fixtures, mockEimzo } from '@imzokit/testing';
import { describe, expect, it } from 'vitest';
import { runDoctor } from '../src/doctor.ts';

const run = async (transport: Parameters<typeof runDoctor>[0]) => {
  const lines: string[] = [];
  const code = await runDoctor(transport, (line = '') => lines.push(line));
  return { code, text: lines.join('\n') };
};

describe('imzokit doctor', () => {
  it('lists every key with owner and expiry, once per key', async () => {
    const copy = { ...fixtures.pfx.valid, disk: 'E:\\' };
    const { code, text } = await run(
      mockEimzo({
        pfx: [fixtures.pfx.valid, copy, fixtures.pfx.expired, fixtures.pfx.organisation],
      }),
    );
    expect(code).toBe(0);
    expect(text).toContain('E-IMZO 6.3.7');
    expect(text).toContain('3 keys:');
    expect(text).toContain('Ivanov Ivan, PINFL 30000000000000 (valid to 2028-01-01)');
    expect(text).toContain('also at E:\\DSKEYS\\DS3000000000000_valid.pfx');
    expect(text).toContain('EXPIRED 2022-01-01');
    expect(text).toContain('org TIN 301234567');
    expect(text).not.toContain('test key');
  });

  it('explains how to get a test key when there is no valid key', async () => {
    const { text } = await run(mockEimzo({ pfx: [fixtures.pfx.expired] }));
    expect(text).toContain('wss://test.e-imzo.uz/idcard-emulator');
    expect(text).toContain('https://test.e-imzo.uz/registrator/public/ckc.html');
  });

  it('says what to do when E-IMZO is not running', async () => {
    const { code, text } = await run(mockEimzo({ offline: true }));
    expect(code).toBe(1);
    expect(text).toContain('E-IMZO: not-installed');
    expect(text).toContain('https://e-imzo.soliq.uz/download');
    expect(text).toContain('npx imzokit mock-server');
  });
});
