import { type MockEimzo, type MockEimzoOptions, mockEimzo } from './eimzo.ts';
import { fixtures } from './fixtures.ts';

/**
 * Store options for demo mode: a fake desktop E-IMZO with three test keys (valid, expired,
 * organisation), so you can build the whole UI before you have E-IMZO or a key. Pair it with
 * `npx imzokit mock-server` on the backend, which accepts these fake signatures.
 *
 * Import it lazily so production bundles never contain it:
 *
 * @example
 * const options = import.meta.env.DEV
 *   ? await import('@imzokit/testing').then((m) => m.demoOptions())
 *   : {};
 * <ImzoProvider options={options}>
 */
export function demoOptions(options: MockEimzoOptions = {}): { desktop: { transport: MockEimzo } } {
  return {
    desktop: {
      transport: mockEimzo({
        pfx: [fixtures.pfx.valid, fixtures.pfx.organisation, fixtures.pfx.expired],
        ...options,
      }),
    },
  };
}
