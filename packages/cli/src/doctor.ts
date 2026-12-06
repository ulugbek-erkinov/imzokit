import { probeDesktop } from '@imzokit/desktop';
import type { Transport } from '@imzokit/transport';

const TEST_KEY_STEPS = [
  'No key to test with? Get a free test key (official E-IMZO test environment):',
  '    1. E-IMZO tray menu → Разработка → Эмулятор ID-карты',
  '    2. Address: wss://test.e-imzo.uz/idcard-emulator → Enable → OK',
  '    3. Create a key: https://test.e-imzo.uz/registrator/public/ckc.html',
  '    4. Check it works: https://test.e-imzo.uz/demo/index.php',
  '  Or build without E-IMZO: npx imzokit mock-server + demoOptions() from @imzokit/testing',
];

const NEXT_STEP: Partial<Record<string, string[]>> = {
  'not-installed': [
    'E-IMZO is not running on this computer.',
    '    Install it: https://e-imzo.soliq.uz/download, then start it (tray icon) and run doctor again.',
    '    Or build without E-IMZO: npx imzokit mock-server + demoOptions() from @imzokit/testing',
  ],
  outdated: ['Update E-IMZO: https://e-imzo.soliq.uz/download'],
  'api-key-rejected': [
    'E-IMZO older than v6 rejected the API key. Update E-IMZO, or turn on',
    '    "Режим разработчика" in its tray menu for test domains.',
  ],
};

const day = (d: Date | undefined): string => d?.toISOString().slice(0, 10) ?? '?';

/** `imzokit doctor`: what works on this computer, and what to do next. */
export async function runDoctor(
  transport: Transport,
  out: (line?: string) => void,
): Promise<number> {
  const ok = (m: string): void => out(`  ✔ ${m}`);
  const bad = (m: string): void => out(`  ✖ ${m}`);
  const major = Number(process.versions.node.split('.')[0]);
  (major >= 22 ? ok : bad)(
    `Node.js ${process.versions.node}${major >= 26 ? '' : ' (26 LTS recommended)'}`,
  );
  const state = await probeDesktop({ transport });
  if (state.status !== 'ready') {
    bad(`E-IMZO: ${state.status}${'error' in state ? ` (${state.error.message})` : ''}`);
    for (const line of NEXT_STEP[state.status] ?? []) out(`  → ${line.trimStart()}`);
    return 1;
  }
  const { client } = state;
  ok(`E-IMZO ${client.version.text}${client.version.edition ? ` ${client.version.edition}` : ''}`);
  const plugins = [...new Set([...client.caller.methods].map((m) => m.split('.')[0]))];
  ok(`${plugins.length} plugins, ${client.caller.methods.size} methods: ${plugins.join(', ')}`);
  const failed: string[] = [];
  const keys = await client.keys.all({ onSourceError: (kind) => failed.push(kind) });
  if (failed.length > 0) bad(`could not read: ${failed.join(', ')}`);
  if (keys.length === 0) {
    bad('no keys found');
  } else {
    ok(`${keys.length} key${keys.length === 1 ? '' : 's'}:`);
    for (const key of keys) {
      const who = [
        key.label,
        key.pinfl && `PINFL ${key.pinfl}`,
        key.organizationTin && `org TIN ${key.organizationTin}`,
      ]
        .filter(Boolean)
        .join(', ');
      const when = key.hardware
        ? 'device'
        : key.expired
          ? `EXPIRED ${day(key.validTo)}`
          : `valid to ${day(key.validTo)}`;
      out(`      ${key.expired ? '✖' : '•'} ${key.kind.padEnd(6)} ${who} (${when})`);
      for (const where of key.locations.slice(1)) out(`               also at ${where}`);
    }
  }
  if (!keys.some((k) => !k.expired))
    for (const line of TEST_KEY_STEPS) out(`  → ${line.trimStart()}`);
  return 0;
}
