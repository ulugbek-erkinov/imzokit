# ImzoKit — E-IMZO SDK for JavaScript and TypeScript

**E-IMZO** (elektron raqamli imzo, ERI, ЭЦП) sign-in and document signing for the web, mobile and backend, in one typed SDK.
Desktop E-IMZO, the E-IMZO ID-CARD phone app and e-imzo-server, with ready adapters for React, Vue, Angular,
Svelte, Web Components, React Native and Node.js.

[Hujjatlar (oʻzbekcha)](https://ulugbek-erkinov.github.io/imzokit/) ·
[Documentation (English)](https://ulugbek-erkinov.github.io/imzokit/en/) ·
[Документация (русский)](https://ulugbek-erkinov.github.io/imzokit/ru/)

> ImzoKit is an independent, unofficial project; it wraps the official E-IMZO software and never redistributes it.
> It is the new name of **imzo-agnost**, whose apps keep working through
> [`@imzokit/compat`](https://ulugbek-erkinov.github.io/imzokit/en/migrate).

## Sign-in in three steps

**1. Backend: one line** (`npm i @imzokit/server`)

```ts
import express from 'express';
import { imzokit } from '@imzokit/server/express';

const app = express();
app.use(
  imzokit({
    server: 'http://127.0.0.1:8080', // your e-imzo-server
    host: 'example.uz',              // the domain your API-KEY is for
    onLogin: (user, req: express.Request) => {
      req.session.user = user;        // { name, pinfl, tin, organization, organizationTin, title }
    },
  }),
);
```

This mounts the `/frontend/*` proxy (allowlist only, never `/backend/*`), `POST /api/auth/login`,
`POST /api/auth/mobile`, `POST /api/documents/verify` and `GET /api/health`. Not on Express?
`createImzoApp().fetch(request)` works in Hono, Next.js, Bun, Deno and Workers; Python, PHP, Go and Java
examples are in [`examples/backend`](examples/backend).

**2. Frontend: one tag** — any page, PHP, Django or Laravel templates, or inside React/Vue/Angular/Svelte

```html
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="uz"></imzo-login>

<script>
  document.querySelector('imzo-login')
    .addEventListener('imzo-login', () => location.assign('/cabinet'));
</script>
```

It shows the E-IMZO state (with a download link when E-IMZO is missing), the user's valid keys, the
“E-IMZO app (ID card)” QR code, and readable errors in Uzbek, Russian or English.

**Or build your own UI with hooks** (`npm i @imzokit/react`; the same names exist for Vue, Angular and Svelte):

```tsx
import { describeError, ImzoProvider, useKeys, useLogin } from '@imzokit/react';

function Login() {
  const { keys } = useKeys();   // [{ id, label, name, pinfl, tin, validTo, expired, … }], asked once
  const login = useLogin();     // challenge → sign → POST /api/auth/login → { user }
  if (login.result) return <p>Xush kelibsiz, {login.result.user.name}</p>;
  return (
    <>
      {keys.filter((k) => !k.expired).map((k) => (
        <button key={k.id} onClick={() => login.run(k)}>{k.label}</button>
      ))}
      <button onClick={() => login.run('mobile')}>E-IMZO ilovasi (ID-karta)</button>
      {login.prompt?.type === 'qr' && <div dangerouslySetInnerHTML={{ __html: login.prompt.svg }} />}
      {login.error && <p role="alert">{describeError(login.error)}</p>}
    </>
  );
}

export const App = () => <ImzoProvider><Login /></ImzoProvider>;
```

**3. Run it today, with no E-IMZO and no key**

```sh
npx imzokit mock-server     # fake e-imzo-server on 127.0.0.1:8080
```

```ts
// development only: a fake E-IMZO with three test keys
const options = import.meta.env.DEV ? await import('@imzokit/testing').then((m) => m.demoOptions()) : {};
// <ImzoProvider options={options}> · createImzoPlugin(options) · configureImzo(options)
```

Then move to the real E-IMZO with a **free test key** from the official test environment:
[Sandbox: get a test key](https://ulugbek-erkinov.github.io/imzokit/en/guides/sandbox).
Coming from the official PHP demo (`e-imzo-client.js`, `auth.php`)? See
[From the official demo to ImzoKit](https://ulugbek-erkinov.github.io/imzokit/en/guides/from-official-demo).
`npx imzokit doctor` tells you what works on your computer and what to do next.

## Why ImzoKit

- **One line per side.** `imzokit()` on the backend, `<imzo-login>` or `useLogin()` on the frontend.
- **Clean, consistent data.** A key is one flat object (`name`, `pinfl`, `tin`, `organizationTin`, `validTo`,
  `expired`) with the same field names as the `user` your backend returns. A key copied to several disks is
  listed once.
- **Matches E-IMZO 6.3.7 exactly.** Plugin methods and types are generated from E-IMZO's own `apidoc`
  (11 plugins, 43 methods); a new E-IMZO release becomes a reviewable diff.
- **Every channel.** Desktop E-IMZO over `wss://127.0.0.1:64443`, the E-IMZO ID-CARD app (QR on desktop,
  `eimzo://` deeplink on phones), and a typed e-imzo-server client with multi-signature `joinAndVerify`.
- **Secure by default.** Key ids live in memory only, `/backend/*` cannot be bundled into a browser build,
  status `-1` (VPN down) is never reported as an invalid signature, no runtime dependencies in the core.
- **Robust.** Keys are reloaded before E-IMZO's 24-hour key id expires, the phone flow rides out network
  blips, and React StrictMode or ten `useKeys()` calls still ask E-IMZO once.
- **Ready for Chrome 147.** Handles the Local Network Access prompt that now guards every connection to `127.0.0.1`.
- **Verified cryptography.** The OzDSt 1106 hash for the mobile QR code matches the official JavaScript and Java
  implementations byte for byte (`spec/vectors`).

## Examples

[`examples/`](examples) holds 18 complete apps, and **every frontend works with every backend**:
React, Vue, Angular, Svelte, Next.js, Nuxt, vanilla TS, Web Components (CDN), React Native / Expo, and
Express, Fastify, Hono, NestJS, FastAPI, Django, PHP / Laravel, Go, Spring Boot, plus e-imzo-server
deployment with Docker Compose, nginx, Caddy and systemd. CI runs one contract test against every
backend and clicks through every frontend in Chrome.

```sh
pnpm install && pnpm build
pnpm mock-server                                 # fake e-imzo-server
pnpm --filter @examples/backend-express start
pnpm --filter @examples/frontend-react dev       # open http://localhost:5173/?mock
```

## Packages

| Package | For |
| --- | --- |
| [`@imzokit/server`](packages/server) | Backend: `imzokit()` for Express, `createImzoApp()` for Fetch runtimes, typed e-imzo-server client |
| [`@imzokit/elements`](packages/elements) | `<imzo-login>` and other Web Components for any HTML page; one ≈20 KB (gzip) script |
| [`@imzokit/react`](packages/react) · [`vue`](packages/vue) · [`angular`](packages/angular) · [`svelte`](packages/svelte) | Framework adapters: `useKeys`, `useLogin`, `useSign`, `useMobileSign` |
| [`@imzokit/core`](packages/core) | Framework-free store, login flow, `describeStatus()` / `describeError()` texts |
| [`@imzokit/react-native`](packages/react-native) | React Native / Expo hook and config plugin |
| [`@imzokit/testing`](packages/testing) | Fake E-IMZO and e-imzo-server for tests and demo mode |
| [`imzokit`](packages/cli) | CLI: `doctor`, `apidoc`, `server`, `mock-server`, `migrate` |
| [`@imzokit/compat`](packages/compat) | The imzo-agnost 1.x API and the official demo's `EIMZOClient` |
| [`@imzokit/desktop`](packages/desktop) · [`mobile`](packages/mobile) · [`gost`](packages/gost) · [`protocol`](packages/protocol) · [`transport`](packages/transport) | Building blocks |

## Development

Requires Node.js 26 (see `.nvmrc`; 22+ works) and pnpm 12.

```sh
pnpm install
pnpm build && pnpm test      # all packages, via Turborepo
pnpm lint && pnpm typecheck
pnpm docs:dev                # VitePress docs on http://localhost:5173/imzokit/
pnpm examples:e2e            # contract test for every JS backend example
pnpm examples:browser        # every frontend example in Chrome
npx imzokit doctor           # check E-IMZO on this computer
```

New E-IMZO version? Run `npx imzokit apidoc --out spec/apidoc` on a computer with E-IMZO, then
`pnpm codegen`, and review the diff. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## Acknowledgements

The integration follows the official E-IMZO integration guide,
[qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc), whose test environment (test.e-imzo.uz) the sandbox guide uses.

## License

[ISC](LICENSE)
