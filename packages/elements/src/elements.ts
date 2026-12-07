import {
  createLogin,
  describeError,
  describeStatus,
  type ImzoSnapshot,
  isImzoError,
  type KeyRef,
  keyRefId,
  keyRefLabel,
  type LoginResult,
  type MobileEvent,
  type MobileIntent,
} from '@imzokit/core';
import { encodeQr, qrPath } from '@imzokit/mobile';
import { h, ImzoElement } from './base.ts';
import { t } from './i18n.ts';

/** `<imzo-status>`: what the user needs to do before signing (install E-IMZO, allow access, ...). */
export class ImzoStatusElement extends ImzoElement {
  protected render(s: ImzoSnapshot): Node[] {
    const status = describeStatus(s, this.locale);
    const part = status.tone === 'warning' || status.tone === 'error' ? 'message error' : 'message';
    const nodes: Node[] = [h('p', { part, 'data-tone': status.tone }, status.text)];
    if (status.action) {
      nodes.push(
        h(
          'a',
          { part: 'link', href: status.action.href, target: '_blank', rel: 'noopener' },
          status.action.label,
        ),
      );
    }
    return nodes;
  }
}

/**
 * `<imzo-key-picker>`: radio list of desktop keys. Expired certificates are shown but disabled.
 * Read `.value` (a KeyRef) or listen for `imzo-key-change`.
 */
export class ImzoKeyPickerElement extends ImzoElement {
  #value: KeyRef | undefined;
  #requested = false;

  constructor() {
    super(`
      fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: .5em; }
      label { display: flex; gap: .5em; align-items: baseline; padding: .5em; border: 1px solid var(--imzo-border, #d0d5dd); border-radius: var(--imzo-radius, 8px); }
      label[aria-disabled="true"] { opacity: .55; }
      small { color: var(--imzo-muted, #667085); }
    `);
  }

  get value(): KeyRef | undefined {
    return this.#value;
  }

  protected render(s: ImzoSnapshot): Node[] {
    if (s.channel !== 'desktop') return [];
    if (!this.#requested) {
      this.#requested = true;
      const kinds = this.getAttribute('kinds')?.split(/\s+/).filter(Boolean) as
        | KeyRef['kind'][]
        | undefined;
      void (kinds ? this.store.refreshKeys({ kinds }) : this.store.ensureKeys()).catch(
        () => undefined,
      );
    }
    if (s.keysLoading && s.keys.length === 0) return [h('p', { part: 'message' }, '…')];
    if (s.keys.length === 0) return [h('p', { part: 'message' }, t(this.locale, 'noKeys'))];

    const fieldset = h('fieldset', { part: 'list' });
    for (const key of s.keys) {
      const id = keyRefId(key);
      const expired = key.expired;
      const input = h('input', {
        type: 'radio',
        name: 'imzo-key',
        value: id,
        disabled: expired,
      }) as HTMLInputElement;
      input.checked = this.#value !== undefined && keyRefId(this.#value) === id;
      input.addEventListener('change', () => {
        this.#value = key;
        this.emit('imzo-key-change', key);
      });
      const details = key.hardware
        ? ''
        : `${key.pinfl ?? key.organizationTin ?? ''} · ${expired ? t(this.locale, 'expired') : `${t(this.locale, 'validTo')} ${key.validTo?.toLocaleDateString() ?? ''}`}`;
      fieldset.append(
        h(
          'label',
          { part: 'option', 'aria-disabled': expired ? 'true' : 'false' },
          input,
          h('span', {}, keyRefLabel(key)),
          h('small', {}, details),
        ),
      );
    }
    return [fieldset];
  }
}

/**
 * `<imzo-sign-button for="picker-id" data="text to sign">`: signs with the key chosen in the picker.
 * Set `.data` for bytes or a Blob. Emits `imzo-signed` (SignResult) or `imzo-error` (ImzoError).
 */
export class ImzoSignButtonElement extends ImzoElement {
  data: Uint8Array | Blob | string | undefined;
  #busy = false;

  protected render(s: ImzoSnapshot): Node[] {
    const button = h(
      'button',
      { part: 'button', type: 'button', disabled: this.#busy || s.channel !== 'desktop' },
      t(this.locale, this.#busy ? 'signing' : 'sign'),
    );
    button.addEventListener('click', () => void this.#sign());
    return [button];
  }

  async #sign(): Promise<void> {
    const forId = this.getAttribute('for');
    const picker = forId
      ? (this.getRootNode() as Document | ShadowRoot).getElementById(forId)
      : null;
    const key = picker instanceof ImzoKeyPickerElement ? picker.value : undefined;
    if (!key) {
      this.emit('imzo-error', new Error(t(this.locale, 'selectKey')));
      return;
    }
    this.#busy = true;
    this.update();
    try {
      const data = this.data ?? this.getAttribute('data') ?? '';
      this.emit(
        'imzo-signed',
        await this.store.sign(key, data, { detached: this.hasAttribute('detached') }),
      );
    } catch (error) {
      this.emit('imzo-error', error);
    } finally {
      this.#busy = false;
      this.update();
    }
  }
}

/**
 * `<imzo-mobile-qr>`: runs the ID-card flow on `start()`: a QR code on desktops, an
 * "Open E-IMZO" link on phones. Set `.document` to sign; leave it unset for login.
 * Emits `imzo-mobile-done` ({ documentId }) or `imzo-error`.
 */
export class ImzoMobileQrElement extends ImzoElement {
  document: Uint8Array | Blob | string | undefined;
  #view: Node[] = [];

  constructor() {
    super(
      'svg { width: var(--imzo-qr-size, 240px); height: auto; display: block; } p { margin: .5em 0 0; }',
    );
  }

  protected render(): Node[] {
    return this.#view;
  }

  #show(...nodes: Node[]): void {
    this.#view = nodes;
    this.update();
  }

  /** Start a session. Resolves with the documentId your backend should verify. */
  async start(): Promise<string | undefined> {
    const lang = this.locale;
    const intent: MobileIntent =
      this.document === undefined ? { auth: true } : { sign: this.document };
    try {
      const done = await this.store.mobileSign(intent, (event) => {
        if (event.type === 'qr')
          this.#show(qrSvg(event.code), h('p', { part: 'message' }, t(lang, 'scanQr')));
        if (event.type === 'deeplink')
          this.#show(h('a', { part: 'link button', href: event.url }, t(lang, 'openApp')));
        if (event.type === 'waiting') {
          const last = this.#view.filter(
            (n) => !(n instanceof HTMLElement && n.dataset.waiting === ''),
          );
          const note = h(
            'p',
            { part: 'message', 'data-waiting': true },
            t(lang, 'waiting', { seconds: Math.ceil(event.remainingMs / 1000) }),
          );
          this.#show(...last, note);
        }
      });
      this.#show(h('p', { part: 'message' }, t(lang, 'done')));
      this.emit('imzo-mobile-done', { documentId: done.documentId });
      return done.documentId;
    } catch (error) {
      this.#show(
        h('p', { part: 'message error' }, isImzoError(error) ? error.message : String(error)),
      );
      this.emit('imzo-error', error);
      return undefined;
    }
  }
}

/**
 * `<imzo-login>`: the whole sign-in in one tag. Shows the connection state (with the download
 * link when E-IMZO is missing), the user's keys, "Sign in with a key" and "E-IMZO app (ID card)"
 * buttons, the QR code or deeplink, and readable errors. Talks to the routes `@imzokit/server`
 * mounts; change them with `login-url`, `mobile-login-url` and `challenge-url`.
 *
 * Emits `imzo-login` with your backend's JSON (`{ user }`), or `imzo-error`.
 *
 * @example
 * <imzo-login lang="uz"></imzo-login>
 * <script>
 *   document.querySelector('imzo-login')
 *     .addEventListener('imzo-login', (e) => location.assign('/cabinet'));
 * </script>
 */
export class ImzoLoginElement extends ImzoElement {
  #keyId: string | undefined;
  #busy: 'key' | 'mobile' | undefined;
  #error: unknown;
  #user: LoginResult['user'] | undefined;
  #mobile: MobileEvent | undefined;
  #remaining: number | undefined;

  constructor() {
    super(`
      :host { display: grid; gap: .75em; }
      .row { display: flex; flex-wrap: wrap; gap: .5em; }
      select { font: inherit; padding: .45em; border-radius: var(--imzo-radius, 8px); border: 1px solid var(--imzo-border, #d0d5dd); min-width: 16em; }
      button.secondary { background: transparent; color: var(--imzo-accent, #0b6bcb); }
      [part~="status"][data-tone="warning"], [part~="status"][data-tone="error"] { color: var(--imzo-error-color, #b42318); }
      svg { width: var(--imzo-qr-size, 220px); height: auto; display: block; }
    `);
  }

  #login() {
    const challenge = this.getAttribute('challenge-url');
    const login = this.getAttribute('login-url');
    const mobileLogin = this.getAttribute('mobile-login-url');
    return createLogin<LoginResult>(this.store, {
      ...(challenge ? { challenge } : {}),
      ...(login ? { login } : {}),
      ...(mobileLogin ? { mobileLogin } : {}),
    });
  }

  async #run(target: KeyRef | 'mobile'): Promise<void> {
    this.#busy = target === 'mobile' ? 'mobile' : 'key';
    this.#error = undefined;
    this.#mobile = undefined;
    this.update();
    try {
      const result = await this.#login()(target, {
        onEvent: (event) => {
          if (event.type === 'qr' || event.type === 'deeplink') this.#mobile = event;
          if (event.type === 'waiting') this.#remaining = event.remainingMs;
          this.update();
        },
      });
      this.#user = result.user;
      this.emit('imzo-login', result);
    } catch (error) {
      this.#error = error;
      this.emit('imzo-error', error);
    } finally {
      this.#busy = undefined;
      this.#mobile = undefined;
      this.#remaining = undefined;
      this.update();
    }
  }

  protected render(s: ImzoSnapshot): Node[] {
    const lang = this.locale;
    if (this.#user) {
      return [h('p', { part: 'message success' }, t(lang, 'signedIn', { name: this.#user.name }))];
    }
    const status = describeStatus(s, lang);
    const nodes: Node[] = [
      h(
        'p',
        { part: 'message status', 'data-tone': status.tone },
        status.text,
        status.action &&
          h(
            'span',
            {},
            ' ',
            h(
              'a',
              { part: 'link', href: status.action.href, target: '_blank', rel: 'noopener' },
              status.action.label,
            ),
          ),
      ),
    ];
    if (s.status === 'idle' || s.status === 'connecting') return nodes;

    const row = h('div', { class: 'row' });
    if (s.channel === 'desktop') {
      if (s.status === 'ready') void this.store.ensureKeys().catch(() => undefined);
      const usable = s.keys.filter((k) => !k.expired);
      if (usable.length === 0) {
        nodes.push(h('p', { part: 'message' }, s.keysLoading ? '…' : t(lang, 'noKeys')));
      } else {
        const selected = usable.find((k) => k.id === this.#keyId) ?? usable[0];
        const select = h('select', {
          part: 'select',
          'aria-label': t(lang, 'selectKey'),
        }) as HTMLSelectElement;
        for (const key of usable) {
          const option = h('option', { value: key.id }, keyRefLabel(key)) as HTMLOptionElement;
          option.selected = key === selected;
          select.append(option);
        }
        select.addEventListener('change', () => {
          this.#keyId = select.value;
        });
        const button = h(
          'button',
          { part: 'button', type: 'button', disabled: this.#busy !== undefined },
          t(lang, this.#busy === 'key' ? 'signingIn' : 'loginWithKey'),
        );
        button.addEventListener('click', () => {
          const key = usable.find((k) => k.id === (this.#keyId ?? select.value)) ?? selected;
          if (key) void this.#run(key);
        });
        row.append(select, button);
      }
    }
    // After installing or allowing E-IMZO the user should not have to reload the page.
    const canRetry =
      s.desktop === 'not-installed' || s.desktop === 'permission-denied' || s.status !== 'ready';
    if (s.status === 'ready') {
      const app = h(
        'button',
        {
          part: 'button secondary',
          class: s.channel === 'desktop' ? 'secondary' : undefined,
          type: 'button',
          disabled: this.#busy !== undefined,
        },
        t(lang, 'loginWithApp'),
      );
      app.addEventListener('click', () => void this.#run('mobile'));
      row.append(app);
    }
    if (canRetry) {
      const again = h(
        'button',
        {
          part: 'button secondary',
          class: 'secondary',
          type: 'button',
          disabled: this.#busy !== undefined,
        },
        t(lang, 'tryAgain'),
      );
      again.addEventListener('click', () => void this.store.reconnect());
      row.append(again);
    }
    nodes.push(row);

    const prompt = this.#mobile;
    if (prompt?.type === 'qr') {
      nodes.push(qrSvg(prompt.code), h('p', { part: 'message' }, t(lang, 'scanQr')));
    } else if (prompt?.type === 'deeplink') {
      nodes.push(h('a', { part: 'link button', href: prompt.url }, t(lang, 'openApp')));
    }
    if (prompt && this.#remaining !== undefined) {
      nodes.push(
        h(
          'p',
          { part: 'message' },
          t(lang, 'waiting', { seconds: Math.ceil(this.#remaining / 1000) }),
        ),
      );
    }
    if (this.#error) {
      nodes.push(
        h('p', { part: 'message error', role: 'alert' }, describeError(this.#error, lang)),
      );
    }
    return nodes;
  }
}

/** Build the QR as SVG DOM nodes (no innerHTML). */
function qrSvg(code: string): SVGSVGElement {
  const qr = encodeQr(code);
  const ns = 'http://www.w3.org/2000/svg';
  const full = String(qr.size + 8);
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${full} ${full}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'E-IMZO QR');
  svg.setAttribute('part', 'qr');
  const bg = document.createElementNS(ns, 'rect');
  bg.setAttribute('width', '100%');
  bg.setAttribute('height', '100%');
  bg.setAttribute('fill', '#fff');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', qrPath(qr, 4));
  path.setAttribute('fill', '#000');
  svg.append(bg, path);
  return svg;
}

const TAGS = {
  'imzo-login': ImzoLoginElement,
  'imzo-status': ImzoStatusElement,
  'imzo-key-picker': ImzoKeyPickerElement,
  'imzo-sign-button': ImzoSignButtonElement,
  'imzo-mobile-qr': ImzoMobileQrElement,
} as const;

/** Register the custom elements (idempotent). */
export function defineImzoElements(registry: CustomElementRegistry = customElements): void {
  for (const [tag, ctor] of Object.entries(TAGS))
    if (!registry.get(tag)) registry.define(tag, ctor);
}
