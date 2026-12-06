import { connectDesktop } from '@imzokit/desktop';

const client = await connectDesktop();
const keys = await client.keys.all();                 // show these to the user
const key = keys.find((k) => !k.expired);          // { id, label, name, pinfl, … }

const { challenge } = await fetch('/frontend/challenge').then((r) => r.json());
await using handle = await client.keys.load(key);     // unloaded automatically at the end of the block
const { pkcs7 } = await handle.sign(challenge);

await fetch('/api/auth/login', { method: 'POST', body: pkcs7 });
