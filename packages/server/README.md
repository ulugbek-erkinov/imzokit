# @imzokit/server

E-IMZO server SDK: every E-IMZO route in one line, a typed e-imzo-server client and a safe /frontend proxy.

```sh
npm i @imzokit/server
```

## Usage

```ts
import express from 'express';
import { imzokit } from '@imzokit/server/express';

const app = express();
app.use(
  imzokit({
    server: 'http://e-imzo-server:8080', // private network only
    host: 'example.uz',                   // your domain, sent as Host
    onLogin: (user, req: express.Request) => {
      req.session.user = user; // { name, pinfl, tin, organization, organizationTin, title }
    },
  }),
);
// Mounts /frontend/* (allowlist), POST /api/auth/login, POST /api/auth/mobile,
// POST /api/documents/verify, GET /api/health.

// Hono, Next.js, Bun, Deno, Workers:
// const imzo = createImzoApp({ server, host });
// const response = await imzo.fetch(request); // undefined for other paths
```

## API

| | |
| --- | --- |
| `imzokit({ server, host, onLogin })` · `/express` | Every route in one Express/Connect middleware; `onLogin(user, req, res)` creates your session |
| `createImzoApp({ server, host })` | The same routes as `app.fetch(request)` for Fetch runtimes, or `app.handle()` for anything else |
| `createImzoServer({ baseUrl, host })` | `challenge`, `auth`, `timestamp`, `verifyAttached`, `verifyDetached`, `join`, `mobile.*`, `health` — results are `ok` / `rejected` / `infrastructure` |
| `createImzoHandlers(server)` | `login`, `mobileLogin`, `verifyDocument`, `health` → `{ status: 200·400·401·503, body }` for any framework |
| `createFrontendProxy` · `/express` | Forwards only the browser routes, adds `Host` and `X-Real-IP`, answers 503 when e-imzo-server is down |
| `personOf(subject)` | `{ name, pinfl, tin, organizationTin, organization, title }` |

## Links

- Documentation: [Oʻzbekcha](https://ulugbek-erkinov.github.io/imzokit/frameworks/node-express) · [English](https://ulugbek-erkinov.github.io/imzokit/en/frameworks/node-express) · [Русский](https://ulugbek-erkinov.github.io/imzokit/ru/frameworks/node-express)
- Examples for React, Vue, Angular, Svelte, Next.js, Nuxt, Express, FastAPI, Laravel, Go, Spring Boot: [examples](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples)
- Source: [packages/server](https://github.com/ulugbek-erkinov/imzokit/tree/main/packages/server)

Part of [ImzoKit](https://github.com/ulugbek-erkinov/imzokit), the E-IMZO SDK (E-IMZO, ERI, ЭЦП, elektron raqamli imzo).
ImzoKit is an independent project and is not affiliated with the developer of E-IMZO. License: ISC.
