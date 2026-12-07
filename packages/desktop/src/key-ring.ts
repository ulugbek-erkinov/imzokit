import type { SendOptions } from '@imzokit/transport';
import type { KeyHandle } from './key-handle.ts';
import { type KeyRef, keyRefId } from './key-ref.ts';
import type { KeyStore } from './key-store.ts';

/**
 * E-IMZO keeps a loaded key id for 24 hours (official docs, section 1.3). Reload a little
 * earlier so a long-open page never signs with an id E-IMZO has already dropped.
 */
const KEY_ID_LIFETIME_MS = 23 * 60 * 60 * 1000;

/**
 * Page-lifetime cache of loaded keys. Reusing one handle per key keeps E-IMZO's password memory
 * working (a new `load_key` would ask again). Lives in memory only and never touches storage.
 * Disposed automatically on `pagehide` in browsers.
 */
export class KeyRing implements AsyncDisposable {
  readonly #store: KeyStore;
  readonly #handles = new Map<string, { handle: Promise<KeyHandle>; loadedAt: number }>();
  readonly #maxAgeMs: number;
  readonly #now: () => number;
  readonly #onPageHide = (): void => void this.clear();

  constructor(
    store: KeyStore,
    options: { disposeOnPageHide?: boolean; maxAgeMs?: number; now?: () => number } = {},
  ) {
    this.#store = store;
    this.#maxAgeMs = options.maxAgeMs ?? KEY_ID_LIFETIME_MS;
    this.#now = options.now ?? Date.now;
    if ((options.disposeOnPageHide ?? true) && typeof globalThis.addEventListener === 'function') {
      globalThis.addEventListener('pagehide', this.#onPageHide);
    }
  }

  /** The loaded handle for this key, loading it on first use. Concurrent calls share one load. */
  get(ref: KeyRef, options?: SendOptions): Promise<KeyHandle> {
    const id = keyRefId(ref);
    const cached = this.#handles.get(id);
    if (cached && this.#now() - cached.loadedAt < this.#maxAgeMs) return cached.handle;
    if (cached) {
      // E-IMZO forgets a key id after 24 h; load the key again instead of failing to sign.
      void cached.handle.then((h) => h.unload()).catch(() => undefined);
    }
    const handle = this.#store.load(ref, options);
    const entry = { handle, loadedAt: this.#now() };
    this.#handles.set(id, entry);
    handle.catch(() => {
      if (this.#handles.get(id) === entry) this.#handles.delete(id);
    });
    return handle;
  }

  /** Unload one key. */
  async release(ref: KeyRef): Promise<void> {
    const id = keyRefId(ref);
    const entry = this.#handles.get(id);
    this.#handles.delete(id);
    await (await entry?.handle.catch(() => undefined))?.unload();
  }

  /** Unload every key, e.g. on logout. */
  async clear(): Promise<void> {
    const entries = [...this.#handles.values()];
    this.#handles.clear();
    await Promise.all(entries.map(async (e) => (await e.handle.catch(() => undefined))?.unload()));
  }

  get size(): number {
    return this.#handles.size;
  }

  async [Symbol.asyncDispose](): Promise<void> {
    if (typeof globalThis.removeEventListener === 'function')
      globalThis.removeEventListener('pagehide', this.#onPageHide);
    await this.clear();
  }
}
