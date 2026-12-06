---
title: "E-IMZO with Node.js · Express"
description: "Verify E-IMZO signatures in a Node.js · Express backend: challenge login, ID card, document verification and the e-imzo-server proxy. A complete working example."
---

# E-IMZO with Node.js · Express

`imzokit()` mounts every E-IMZO route in one line: the `/frontend/*` proxy (allowlisted routes only), login, ID-card login, document verification and health. Replies map to 200/400/401/503, and `Host` and `X-Real-IP` are sent for you. Create the session in `onLogin`. To wire routes yourself, `createImzoHandlers` is still there.

::: tip
This code passes the same contract test on every pull request (`examples/e2e`).
:::

## Install

```sh
npm i @imzokit/server express
```

## Endpoints

| | |
| --- | --- |
| `GET/POST /frontend/*` | proxy to e-imzo-server (allowlist only) |
| `POST /api/auth/login` | PKCS#7 → `{ user }` |
| `POST /api/auth/mobile` | `{ documentId }` → `{ user }` |
| `POST /api/documents/verify` | `{ document, pkcs7 }` → `{ pkcs7, signers }` |
| `GET /api/health` | `{ ok }` |

## Code

::: code-group
<<< @/../../../examples/backend/express/src/server.ts{ts} [src/server.ts]
:::

## Demo mode (no E-IMZO)

```sh
npx imzokit mock-server     # fake e-imzo-server on 127.0.0.1:8080
IMZO_SERVER_URL=http://127.0.0.1:8080 IMZO_HOST=localhost …
```

## Full example

[`examples/backend/express`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/backend/express) · Deploying e-imzo-server: [e-imzo-server](/en/guides/e-imzo-server)
