import { createImzo } from '@imzokit/core';

// Desktop E-IMZO on this computer (v6 loads the API-KEY for your domain by itself),
// and the ID card on a phone through your backend's /frontend/mobile proxy.
const imzo = createImzo();

const state = await imzo.connect();
// state.channel: 'desktop' | 'mobile' | undefined
// state.desktop: 'ready' | 'not-installed' | 'permission-denied' | 'outdated' | ...

if (state.channel === 'desktop') {
  const keys = await imzo.refreshKeys();           // PFX, YTKS, ID card, BAIK, CKC
  const key = keys.find((k) => !k.expired);        // { id, label, name, pinfl, tin, validTo, … }
  const { challenge } = await fetch('/frontend/challenge').then((r) => r.json());
  const { pkcs7 } = await imzo.sign(key, challenge);
  await fetch('/api/auth/login', { method: 'POST', body: pkcs7 });
}
