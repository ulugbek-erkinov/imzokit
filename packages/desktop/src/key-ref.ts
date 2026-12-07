import { type CertSummary, isExpired } from '@imzokit/protocol';

/** Where a key lives. Each kind maps to one E-IMZO plugin. */
export type KeyKind = 'pfx' | 'ytks' | 'idcard' | 'baikey' | 'ckc' | 'uzgrd' | 'ftjc';

/**
 * A key the user can pick: one flat object with the certificate owner, ready to render and safe
 * to log. The field names match `Person` from `@imzokit/server`, so the same `pinfl` / `tin` /
 * `organizationTin` mean the same thing in the browser and on your backend.
 *
 * Pass the object itself to `sign()` / `login.run()`; to keep a selection (a `<select>` value,
 * a URL), store `id` and look the key up again in the current list.
 */
export interface KeyRef {
  /** Stable for this key on this computer. Use it as a React key or `<option value>`. */
  readonly id: string;
  readonly kind: KeyKind;
  /** What to show in a list: the owner's name, or the device type ("ID-karta"). */
  readonly label: string;
  /** Certificate owner (CN), e.g. "IVANOV IVAN". Undefined for hardware devices until signing. */
  readonly name: string | undefined;
  /** Personal identification number (JShShIR, 14 digits). */
  readonly pinfl: string | undefined;
  /** The person's taxpayer number (STIR, certificate UID). */
  readonly tin: string | undefined;
  /** Organisation name (O), for legal-entity keys. */
  readonly organization: string | undefined;
  /** Organisation taxpayer number (STIR), for legal-entity keys. */
  readonly organizationTin: string | undefined;
  /** Position in the organisation (T). */
  readonly title: string | undefined;
  /** Certificate serial number (hex). */
  readonly serialNumber: string | undefined;
  readonly validFrom: Date | undefined;
  readonly validTo: Date | undefined;
  /** True when the certificate has expired. Hardware devices: always false (unknown). */
  readonly expired: boolean;
  /** USB token, ID card or smart card, rather than a key file. */
  readonly hardware: boolean;
  /**
   * Where the key file was found ("D:\DSKEYS\DS123.pfx"). A key copied to several disks is
   * listed once, with every location here.
   */
  readonly locations: readonly string[];

  /**
   * @deprecated Since 0.3. Use the flat fields above. Careful: `cert.tin` is the
   * organisation's TIN (now `organizationTin`); the person's TIN is now `tin`.
   */
  readonly cert?: CertSummary;
  /** @deprecated Since 0.3. Use `locations`. */
  readonly disk?: string;
  /** @deprecated Since 0.3. Use `locations`. */
  readonly path?: string;
  /** @deprecated Since 0.3. Use `locations`. (In 0.2 this was `name`, which is now the owner.) */
  readonly fileName?: string;
  /** @deprecated Since 0.3. Internal E-IMZO alias; use the flat fields. */
  readonly alias?: string;
}

/** Everything E-IMZO needs to load a key. Kept off the public object. */
export type KeySource =
  | {
      kind: 'pfx' | 'ytks';
      disk: string;
      path: string;
      name: string;
      alias: string;
      cert: CertSummary;
    }
  | { kind: 'idcard' | 'baikey' | 'uzgrd' | 'ckc'; devices: readonly unknown[] }
  | { kind: 'ftjc'; cardUID: string; cert: CertSummary };

const SOURCE: unique symbol = Symbol.for('imzokit.keySource');

const DEVICE_LABEL: Record<KeyKind, string> = {
  pfx: 'PFX',
  ytks: 'YTKS',
  idcard: 'ID-karta',
  baikey: 'BAIK token',
  uzgrd: 'UZGUARD token',
  ckc: 'USB token (CKC)',
  ftjc: 'Smart karta',
};

const sourceId = (s: KeySource): string => {
  switch (s.kind) {
    case 'pfx':
    case 'ytks':
      // The certificate, not the file: the same key on two disks is one key.
      return `${s.kind}:${s.cert.serialNumber ?? `${s.disk}:${s.path}:${s.name}`}`;
    case 'ftjc':
      return `ftjc:${s.cardUID}`;
    default:
      // Hardware tokens are addressed by a literal signer id; one per kind.
      return s.kind;
  }
};

const isSep = (ch: string | undefined): boolean => ch === '/' || ch === '\\';

/** Strip path separators from the ends, in linear time (no regex backtracking). */
const trimSeps = (text: string, start: boolean): string => {
  let from = 0;
  let to = text.length;
  if (start) while (from < to && isSep(text[from])) from++;
  while (to > from && isSep(text[to - 1])) to--;
  return text.slice(from, to);
};

const location = (s: KeySource): string[] => {
  if (s.kind !== 'pfx' && s.kind !== 'ytks') return [];
  const sep = s.disk.includes('/') ? '/' : '\\';
  const parts = [trimSeps(s.disk, false), trimSeps(s.path, true)];
  return [[...parts.filter(Boolean), `${s.name}.${s.kind}`].join(sep)];
};

/** "ivanov ivan" (E-IMZO lower-cases aliases) -> "Ivanov Ivan". */
const titleCase = (text: string): string =>
  text
    .toLocaleLowerCase('uz')
    .replace(
      /(^|[\s\-'‘’ʻ])(\p{L})/gu,
      (_, sep: string, ch: string) => sep + ch.toLocaleUpperCase('uz'),
    );

/** Build the public key object from what E-IMZO listed. */
export function createKeyRef(
  source: KeySource,
  locations: readonly string[] = location(source),
): KeyRef {
  const cert = 'cert' in source ? source.cert : undefined;
  const hardware = !cert;
  const ref: KeyRef = {
    id: sourceId(source),
    kind: source.kind,
    label: cert?.cn ? titleCase(cert.cn) : DEVICE_LABEL[source.kind],
    // Upper case, as e-imzo-server returns it, so frontend and backend names compare equal.
    name: cert?.cn ? cert.cn.toLocaleUpperCase('uz') : undefined,
    pinfl: cert?.pinfl,
    tin: cert?.uid,
    organization: cert?.organization,
    organizationTin: cert?.tin,
    title: cert?.title,
    serialNumber: cert?.serialNumber,
    validFrom: cert?.validFrom,
    validTo: cert?.validTo,
    expired: cert ? isExpired(cert) : false,
    hardware,
    locations,
  };
  Object.defineProperty(ref, SOURCE, { value: source, enumerable: false });
  defineLegacy(ref, source);
  return Object.freeze(ref);
}

/** The E-IMZO details behind a key. Throws for objects that did not come from ImzoKit. */
export function keySource(ref: KeyRef): KeySource {
  const source = (ref as unknown as Record<symbol, KeySource | undefined>)[SOURCE];
  if (!source) {
    throw new TypeError(
      'This key did not come from ImzoKit. Pass an item of the keys list (or look it up by id).',
    );
  }
  return source;
}

/** One entry per key: a key file copied to several disks keeps the first copy and all locations. */
export function mergeDuplicates(refs: readonly KeyRef[]): KeyRef[] {
  const byId = new Map<string, KeyRef>();
  for (const ref of refs) {
    const seen = byId.get(ref.id);
    if (!seen) byId.set(ref.id, ref);
    else byId.set(ref.id, createKeyRef(keySource(seen), [...seen.locations, ...ref.locations]));
  }
  return [...byId.values()];
}

/** Stable identity of a key. Same as `ref.id`. */
export function keyRefId(ref: KeyRef): string {
  return ref.id;
}

/** Human label. Same as `ref.label`. */
export function keyRefLabel(ref: KeyRef): string {
  return ref.label;
}

/**
 * 0.2 field names, kept for one minor version. They are not enumerable, so they never show up
 * in JSON, logs or devtools.
 */
function defineLegacy(ref: KeyRef, source: KeySource): void {
  const legacy: Record<string, unknown> = {};
  if (source.kind === 'pfx' || source.kind === 'ytks') {
    Object.assign(legacy, {
      disk: source.disk,
      path: source.path,
      fileName: source.name,
      alias: source.alias,
    });
  }
  if ('cert' in source) legacy.cert = source.cert;
  if (source.kind === 'ftjc') legacy.cardUID = source.cardUID;
  if (source.kind === 'idcard') legacy.readers = source.devices;
  if (source.kind === 'baikey' || source.kind === 'uzgrd') legacy.tokens = source.devices;
  if (source.kind === 'ckc') legacy.devices = source.devices;
  for (const [key, value] of Object.entries(legacy)) {
    Object.defineProperty(ref, key, { value, enumerable: false });
  }
}
