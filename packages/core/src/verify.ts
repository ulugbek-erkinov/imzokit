import { type BytesLike, toBase64, toBytes } from '@imzokit/gost';
import { ImzoError, type VerifyResult } from '@imzokit/protocol';

export interface VerifyEndpoints {
  /** Default `/api/documents/verify` (what `@imzokit/server` mounts). */
  url?: string;
  fetch?: typeof fetch;
  headers?: Record<string, string>;
  /** Default `same-origin`. */
  credentials?: RequestCredentials;
}

/**
 * Ask your backend to timestamp and verify a signature, and to check that it signs exactly
 * `document`. Returns the stamped PKCS#7 to store and who signed.
 *
 * In production your backend should take the document from its own storage rather than from the
 * browser; this helper fits the ImzoKit contract and the examples.
 *
 * @example
 * const { pkcs7 } = await sign.run(key, contract);
 * const { signers } = await verifyDocument(contract, pkcs7);
 */
export async function verifyDocument(
  document: BytesLike,
  pkcs7: string,
  endpoints: VerifyEndpoints = {},
): Promise<VerifyResult> {
  const http = endpoints.fetch ?? ((input, init) => fetch(input, init));
  const response = await http(endpoints.url ?? '/api/documents/verify', {
    method: 'POST',
    credentials: endpoints.credentials ?? 'same-origin',
    headers: { ...endpoints.headers, 'content-type': 'application/json' },
    body: JSON.stringify({ document: toBase64(await toBytes(document)), pkcs7 }),
  });
  const body = (await response.json().catch(() => undefined)) as
    | (VerifyResult & { error?: { code?: string; message?: string } })
    | undefined;
  if (!response.ok || !body) {
    const message = body?.error?.message ?? `HTTP ${response.status}`;
    const code = body?.error?.code === 'DOCUMENT_MISMATCH' ? 'DOCUMENT_MISMATCH' : 'SERVER_STATUS';
    throw new ImzoError(response.status === 503 ? 'NETWORK' : code, message, {
      httpStatus: response.status,
      reason: message,
    });
  }
  return body;
}
