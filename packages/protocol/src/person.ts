/**
 * The certificate owner, as your backend stores it. `@imzokit/server` returns this after a login,
 * and a desktop `KeyRef` uses the same field names, so frontend and backend agree on meaning.
 */
export interface Person {
  /** Owner name (CN) in upper case, e.g. "IVANOV IVAN". */
  name: string;
  /** Personal identification number (JShShIR, 14 digits). */
  pinfl: string | undefined;
  /** The person's taxpayer number (STIR, certificate UID). */
  tin: string | undefined;
  /** Organisation taxpayer number (STIR), for legal-entity keys. */
  organizationTin: string | undefined;
  /** Organisation name (O). */
  organization: string | undefined;
  /** Position (T). */
  title: string | undefined;
}

/** A signer of a verified document. */
export interface Signer extends Person {
  /** Certificate serial number. */
  serialNumber: string;
  /** When it was signed, as e-imzo-server reports it ("2026-11-29 12:00:00", Tashkent time). */
  signingTime: string;
}

/** What `POST /api/auth/login` and `POST /api/auth/mobile` return. */
export interface LoginResult {
  user: Person;
}

/** What `POST /api/documents/verify` returns. */
export interface VerifyResult {
  /** The timestamped PKCS#7 to store. */
  pkcs7: string;
  signers: Signer[];
}
