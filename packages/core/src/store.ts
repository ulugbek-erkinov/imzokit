import {
  type DesktopClient,
  type DesktopOptions,
  type KeyRef,
  type ListKeysOptions,
  probeDesktop,
  type SignOptions,
  type SignResult,
} from '@imzokit/desktop';
import type { BytesLike } from '@imzokit/gost';
import {
  isMobileDevice,
  type MobileDone,
  type MobileEndpoints,
  type MobileEvent,
  type MobileIntent,
  type MobileSessionOptions,
  mobileSign,
} from '@imzokit/mobile';
import { ImzoError } from '@imzokit/protocol';

export type Channel = 'desktop' | 'mobile';

/** Why desktop signing is (not) available. Drives the "install E-IMZO" / "allow access" screens. */
export type DesktopStatus =
  | 'unknown'
  | 'ready'
  | 'not-installed'
  | 'permission-denied'
  | 'outdated'
  | 'api-key-rejected'
  | 'skipped'
  | 'error';

/** Immutable snapshot; a new object on every change (works with useSyncExternalStore and signals). */
export interface ImzoSnapshot {
  status: 'idle' | 'connecting' | 'ready' | 'unavailable';
  /** Channel that will be used for signing. */
  channel: Channel | undefined;
  desktop: DesktopStatus;
  /** E-IMZO version, when connected. */
  version: string | undefined;
  keys: readonly KeyRef[];
  keysLoading: boolean;
  error: ImzoError | undefined;
}

export interface ImzoOptions {
  /** Desktop E-IMZO settings, or `false` to never use it. */
  desktop?: DesktopOptions | false;
  /**
   * Where your backend proxies e-imzo-server's `/frontend/mobile/*` routes. Default
   * `/frontend/mobile` (what `@imzokit/server` mounts). `false` turns the ID-card flow off.
   */
  mobile?: MobileEndpoints | string | false;
  /** Use the mobile flow on phones without probing desktop. Default true. */
  mobileFirstOnPhones?: boolean;
}

const INITIAL: ImzoSnapshot = {
  status: 'idle',
  channel: undefined,
  desktop: 'unknown',
  version: undefined,
  keys: [],
  keysLoading: false,
  error: undefined,
};

/** Framework-neutral ImzoKit state. Every UI adapter is a thin wrapper around this class. */
export class ImzoStore {
  readonly #options: ImzoOptions;
  readonly #listeners = new Set<() => void>();
  #snapshot: ImzoSnapshot = INITIAL;
  #client: DesktopClient | undefined;
  #connecting: Promise<ImzoSnapshot> | undefined;
  #keysLoading: Promise<readonly KeyRef[]> | undefined;
  #keysRequested = false;
  /** Bumped by dispose(), so a connect() that was in flight cannot revive a disposed store. */
  #generation = 0;

  constructor(options: ImzoOptions = {}) {
    this.#options = options;
  }

  getSnapshot = (): ImzoSnapshot => this.#snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  #set(patch: Partial<ImzoSnapshot>): void {
    this.#snapshot = { ...this.#snapshot, ...patch };
    for (const listener of this.#listeners) listener();
  }

  /** The connected desktop client, if any. */
  get desktop(): DesktopClient | undefined {
    return this.#client;
  }

  /**
   * Pick a channel. Safe to call many times: concurrent calls share one attempt, and once
   * connected it resolves at once. Use {@link reconnect} after the user installs or starts E-IMZO.
   */
  connect(): Promise<ImzoSnapshot> {
    if (this.#connecting) return this.#connecting;
    if (this.#snapshot.status !== 'idle') return Promise.resolve(this.#snapshot);
    const connecting = this.#connect().finally(() => {
      if (this.#connecting === connecting) this.#connecting = undefined;
    });
    this.#connecting = connecting;
    return connecting;
  }

  /** Look for E-IMZO again ("Try again" after installing it). Keeps loaded keys. */
  reconnect(): Promise<ImzoSnapshot> {
    if (this.#connecting) return this.#connecting;
    this.#keysRequested = false;
    this.#snapshot = { ...this.#snapshot, status: 'idle' };
    return this.connect();
  }

  get #mobile(): MobileEndpoints | string | undefined {
    const { mobile } = this.#options;
    return mobile === false ? undefined : (mobile ?? '/frontend/mobile');
  }

  async #connect(): Promise<ImzoSnapshot> {
    const { desktop } = this.#options;
    const mobileEnabled = this.#mobile !== undefined;
    const generation = this.#generation;
    this.#set({ status: 'connecting', error: undefined });

    if (
      desktop === false ||
      (mobileEnabled && (this.#options.mobileFirstOnPhones ?? true) && isMobileDevice())
    ) {
      this.#set({
        desktop: 'skipped',
        status: mobileEnabled ? 'ready' : 'unavailable',
        channel: mobileEnabled ? 'mobile' : undefined,
      });
      return this.#snapshot;
    }

    const state = await probeDesktop(desktop ?? {});
    if (generation !== this.#generation) {
      if (state.status === 'ready') await state.client.ring.clear();
      return this.#snapshot;
    }
    if (state.status === 'ready') {
      this.#client = state.client;
      this.#set({
        status: 'ready',
        channel: 'desktop',
        desktop: 'ready',
        version: state.client.version.text,
      });
    } else {
      this.#set({
        status: mobileEnabled ? 'ready' : 'unavailable',
        channel: mobileEnabled ? 'mobile' : undefined,
        desktop: state.status,
        error: 'error' in state ? state.error : undefined,
      });
    }
    return this.#snapshot;
  }

  /**
   * Reload the desktop key list. Returns [] when desktop is not connected. Calls made while a
   * reload is running share it, so E-IMZO is asked once.
   */
  refreshKeys(options?: ListKeysOptions): Promise<readonly KeyRef[]> {
    const client = this.#client;
    if (!client) return Promise.resolve([]);
    if (this.#keysLoading && !options) return this.#keysLoading;
    this.#keysRequested = true;
    this.#set({ keysLoading: true });
    const loading = client.keys.all(options).then(
      (keys) => {
        if (this.#client === client) this.#set({ keys, keysLoading: false });
        return keys;
      },
      (error: unknown) => {
        if (this.#client === client)
          this.#set({ keysLoading: false, error: ImzoError.from(error) });
        throw error;
      },
    );
    if (!options) {
      this.#keysLoading = loading;
      void loading
        .finally(() => {
          if (this.#keysLoading === loading) this.#keysLoading = undefined;
        })
        .catch(() => undefined);
    }
    return loading;
  }

  /**
   * Load the key list once per connection. Every `useKeys()` calls this, so ten components
   * showing keys still cause one request. Use {@link refreshKeys} for a "Reload" button.
   */
  ensureKeys(): Promise<readonly KeyRef[]> {
    if (!this.#client) return Promise.resolve([]);
    if (this.#keysRequested) return this.#keysLoading ?? Promise.resolve(this.#snapshot.keys);
    return this.refreshKeys();
  }

  /** Sign with a desktop key. The key stays loaded (in memory) so E-IMZO's password memory works. */
  async sign(ref: KeyRef, data: BytesLike, options?: SignOptions): Promise<SignResult> {
    if (!this.#client) throw new ImzoError('NOT_RUNNING', 'Desktop E-IMZO is not connected');
    const key = await this.#client.ring.get(ref, options);
    return key.sign(data, options);
  }

  /** Run the ID-card flow with the configured endpoints. */
  mobileSign(
    intent: MobileIntent,
    onEvent?: (event: MobileEvent) => void,
    options: Omit<MobileSessionOptions, 'endpoints' | 'intent'> = {},
  ): Promise<MobileDone> {
    const endpoints = this.#mobile;
    if (endpoints === undefined) {
      return Promise.reject(
        new ImzoError(
          'PLUGIN_UNAVAILABLE',
          'The ID-card flow is turned off (options.mobile: false)',
        ),
      );
    }
    return mobileSign({ ...options, endpoints, intent }, onEvent);
  }

  /** Unload keys and forget the connection (logout). */
  async dispose(): Promise<void> {
    this.#generation++;
    const client = this.#client;
    this.#client = undefined;
    this.#connecting = undefined;
    this.#keysLoading = undefined;
    this.#keysRequested = false;
    this.#set({ ...INITIAL });
    await client?.ring.clear();
  }
}

/** Create the store. Call `connect()` once your UI mounts. */
export function createImzo(options: ImzoOptions = {}): ImzoStore {
  return new ImzoStore(options);
}
