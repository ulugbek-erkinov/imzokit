import type { ImzoOptions } from '@imzokit/core';

/**
 * Demo mode for these examples: open any of them with `?mock` to sign with fake keys, no
 * E-IMZO needed. Run the backend against `npx imzokit mock-server`, which accepts them.
 * In your own app use `demoOptions()` from `@imzokit/testing` the same way.
 */
export const MOCK: boolean =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('mock');

/** Options for createImzo / ImzoProvider / createImzoPlugin / provideImzo / imzoStore. */
export async function imzoOptions(): Promise<ImzoOptions> {
  if (!MOCK) return {};
  // Loaded only in demo mode, so production bundles never contain the mock.
  const { demoOptions } = await import('@imzokit/testing');
  return demoOptions();
}
