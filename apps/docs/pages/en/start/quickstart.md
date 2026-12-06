---
title: "Quick start"
description: "Add E-IMZO login in 3 steps: one line on the backend, one tag or hook on the frontend. Start in demo mode, with no E-IMZO and no key."
---

# Quick start

There are two parts. The **frontend** signs with E-IMZO on the user's computer (or the ID card on their phone). The **backend** checks the signature with e-imzo-server. The browser never talks to e-imzo-server directly.

```
Browser ──► your backend ──► e-imzo-server ──► vpn.e-imzo.uz
  ▲  imzokit()                    (on your server)
  └── E-IMZO (127.0.0.1) or phone (ID card)
```

## 1. Backend: one line

```sh
npm i @imzokit/server
```

::: code-group

```ts [Express]
import express from 'express';
import { imzokit } from '@imzokit/server/express';

const app = express();
app.use(
  imzokit({
    server: 'http://127.0.0.1:8080', // e-imzo-server
    host: 'example.uz',              // the domain your API-KEY is for
    onLogin: (user, req: express.Request) => {
      // user: { name, pinfl, tin, organization, organizationTin, title }
      req.session.user = user;        // create the session here
    },
  }),
);
app.listen(3000);
```

```ts [Hono · Next.js · Bun · Workers]
import { createImzoApp } from '@imzokit/server';

const imzo = createImzoApp({ server: 'http://127.0.0.1:8080', host: 'example.uz' });

// Hono
app.use(async (c, next) => (await imzo.fetch(c.req.raw)) ?? next());

// Next.js: app/frontend/[...path]/route.ts and app/api/[...path]/route.ts
const handle = async (r: Request) => (await imzo.fetch(r)) ?? new Response(null, { status: 404 });
export { handle as GET, handle as POST };
```

:::

That one line mounts:

| Route | What it does |
| --- | --- |
| `/frontend/*` | proxy to e-imzo-server (allowlisted routes only, never `/backend/*`) |
| `POST /api/auth/login` | sign in with a key → `{ user }` |
| `POST /api/auth/mobile` | sign in with the ID card → `{ user }` |
| `POST /api/documents/verify` | verify a signed document → `{ pkcs7, signers }` |
| `GET /api/health` | e-imzo-server and VPN key status |

Python, PHP, Go and Java: [backend examples](/en/examples/).

## 2. Frontend: one tag or one hook

::: code-group

```html [Any page (HTML, PHP, Django)]
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="en"></imzo-login>

<script>
  document.querySelector('imzo-login').addEventListener('imzo-login', (e) => {
    location.assign('/cabinet'); // e.detail.user is who signed in
  });
</script>
```

```tsx [React]
import { describeError, describeStatus, ImzoProvider, useImzo, useKeys, useLogin } from '@imzokit/react';

function Login() {
  const imzo = useImzo();
  const { keys } = useKeys();      // [{ id, label, name, pinfl, validTo, expired, … }]
  const login = useLogin();        // result: { user: Person }
  const status = describeStatus(imzo);

  return (
    <>
      <p>{status.text} {status.action && <a href={status.action.href}>{status.action.label}</a>}</p>
      {keys.filter((k) => !k.expired).map((k) => (
        <button key={k.id} onClick={() => login.run(k)}>{k.label}</button>
      ))}
      <button onClick={() => login.run('mobile')}>E-IMZO app (ID card)</button>
      {login.prompt?.type === 'qr' && <div dangerouslySetInnerHTML={{ __html: login.prompt.svg }} />}
      {login.error && <p role="alert">{describeError(login.error)}</p>}
      {login.result && <p>Welcome, {login.result.user.name}</p>}
    </>
  );
}

export const App = () => <ImzoProvider><Login /></ImzoProvider>;
```

```ts [Vue · Angular · Svelte]
// Vue:     app.use(createImzoPlugin());   useKeys(), useLogin()      — @imzokit/vue
// Angular: provideImzo()                  injectKeys(), injectLogin() — @imzokit/angular
// Svelte:  const imzo = imzoStore();      keysStore(), loginStore()   — @imzokit/svelte
// Same names and results as React. Full examples: /en/frameworks/vue, /en/frameworks/angular, /en/frameworks/svelte
```

:::

`<imzo-login>` shows everything itself: the E-IMZO state (with a download link when it is missing), the key list, the QR code for the ID card and readable errors. The hooks are for building your own design.

## 3. Run it with no E-IMZO and no key

No E-IMZO, VPN key or API-KEY yet? Demo mode lets you click through everything now:

```sh
npx imzokit mock-server            # fake e-imzo-server on 127.0.0.1:8080
```

On the frontend, turn on the fake E-IMZO in development only:

```ts
const options = import.meta.env.DEV
  ? await import('@imzokit/testing').then((m) => m.demoOptions())
  : {};
// <ImzoProvider options={options}> · createImzoPlugin(options) · configureImzo(options)
```

You get three test keys (valid, expired and an organisation key), and the ID-card flow completes in a few seconds.

## Next steps

1. **Test with the real E-IMZO** and a free test key: [Sandbox](/en/guides/sandbox).
2. **Production**: API-KEY, VPN key and SiteID: [Deploy e-imzo-server](/en/guides/e-imzo-server).
3. **Coming from the official PHP demo?** [From the official demo to ImzoKit](/en/guides/from-official-demo).

Check what works on your computer: `npx imzokit doctor`.
