import { OID, type Person, type SubjectName } from '@imzokit/protocol';

export type { Person } from '@imzokit/protocol';

/** Map a subject name (`subjectCertificateInfo.subjectName` or `certificate[0].subjectInfo`) to a {@link Person}. */
export function personOf(subject: SubjectName): Person {
  // Keys are upper case in current e-imzo-server releases; accept any case to be safe.
  const fields = new Map(Object.entries(subject).map(([k, v]) => [k.toUpperCase(), v]));
  const get = (key: string): string | undefined => fields.get(key) || undefined;
  return {
    name: (get('CN') ?? '').toLocaleUpperCase('uz'),
    pinfl: get(OID.PINFL),
    tin: get('UID'),
    organizationTin: get(OID.TIN_LEGAL),
    organization: get('O'),
    title: get('T'),
  };
}
