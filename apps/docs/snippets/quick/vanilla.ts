import { autoLoadKeys, createImzo, createLogin, describeError } from '@imzokit/core';

const qrBox = document.querySelector('#qr') as HTMLElement;
const store = createImzo();
const login = createLogin(store); // result: { user: Person }
autoLoadKeys(store); // keys appear in store.getSnapshot().keys
await store.connect();

const key = store.getSnapshot().keys.find((k) => !k.expired);
try {
  const { user } = key
    ? await login(key) // desktop E-IMZO
    : await login('mobile', { onEvent: (e) => e.type === 'qr' && (qrBox.innerHTML = e.svg) }); // phone
  console.log(`Xush kelibsiz, ${user.name}`);
} catch (error) {
  alert(describeError(error));
}
