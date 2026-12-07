# @imzokit/core

## 0.3.0

### Minor Changes

- 7ec0d1e: One line per side, clean key data, and fixes for repeated requests.
  
  **Backend.** `app.use(imzokit({ server, host, onLogin }))` from `@imzokit/server/express` mounts the `/frontend/*` proxy, `POST /api/auth/login`, `POST /api/auth/mobile`, `POST /api/documents/verify` and `GET /api/health`. `createImzoApp().fetch(request)` does the same for Hono, Next.js, Bun, Deno and Workers.
  
  **Frontend.** `<imzo-login>` is the whole sign-in in one tag. `describeStatus()` and `describeError()` give user-facing sentences in Uzbek, Russian and English for every framework. `verifyDocument()` calls the verify route. `demoOptions()` in `@imzokit/testing` turns on demo mode in your own app. `useLogin()` returns `{ user: Person }` by default; `Person`, `Signer`, `LoginResult` and `VerifyResult` are shared by browser and server.
  
  **Keys (breaking in shape, with deprecated fallbacks).** A key is one frozen, flat object: `id`, `label`, `name`, `pinfl`, `tin`, `organization`, `organizationTin`, `title`, `serialNumber`, `validFrom`, `validTo`, `expired`, `hardware`, `locations`. The field names match `Person`. A key file copied to several disks is listed once. `tin` is now always the person's TIN; in 0.2 `cert.tin` was the organisation's TIN, now `organizationTin`. `key.name` is now the owner (the file name is `key.fileName`). `cert`, `disk`, `path` and `alias` stay readable but hidden from JSON for one minor version.
  
  **Fixes.**
  - `useKeys()` in many components, and React StrictMode, now ask E-IMZO for the key list once; `refreshKeys()` shares a reload in flight; `connect()` does not probe again once connected (`reconnect()` does).
  - The ID-card flow is on by default (`/frontend/mobile`); `mobile: false` turns it off.
  - A loaded key is reloaded after 23 hours, before E-IMZO drops its 24-hour key id.
  - Mobile sessions survive up to three failed status polls in a row.
  - Svelte's `imzoStore()` connects on first subscription, like the other adapters.
  - Backend HTTP statuses are kept as `ImzoError.httpStatus`.
  - `imzokit doctor` lists keys with owner and expiry and prints the official test-key steps when there is no usable key.

### Patch Changes

- Updated dependencies [7ec0d1e]
  - @imzokit/desktop@0.3.0
  - @imzokit/protocol@0.3.0
  - @imzokit/mobile@0.3.0
  - @imzokit/transport@0.3.0

## 0.2.1

### Patch Changes

- 16a01f5: - Every package README now shows real usage and its API, with working documentation links.
  - `imzokit mock-server --listen 0.0.0.0` so the fake e-imzo-server can run inside a container.
- Updated dependencies [16a01f5]
  - @imzokit/desktop@0.2.1
  - @imzokit/gost@0.2.1
  - @imzokit/mobile@0.2.1
  - @imzokit/protocol@0.2.1
  - @imzokit/transport@0.2.1

## 0.2.0

### Minor Changes

- 15c6933: Composables for every framework and ready-made backend endpoints.
  
  - `@imzokit/core`: `createLogin` runs the whole login (challenge, sign with a desktop key or the
    E-IMZO mobile app, send to your backend); `createAction` and `autoLoadKeys` power every adapter.
  - React `useLogin`; Vue `useKeys`, `useSign`, `useMobileSign`, `useLogin`; Angular `injectKeys`,
    `injectSign`, `injectMobileSign`, `injectLogin`; Svelte `keysStore`, `signStore`,
    `mobileSignStore`, `loginStore`. All share one state machine, so they behave the same.
  - `@imzokit/server`: `createImzoHandlers` (login, mobile login, document verification, health,
    mapped to 200/400/401/503), `personOf`, and `ImzoError` re-exported.
  - The `/frontend/*` proxy answers 503 (`{ status: -1 }`) when e-imzo-server is unreachable, instead
    of letting the framework turn the network error into a 500.
  - `imzokit mock-server`: a fake e-imzo-server over HTTP for local development in any language.
- ec7e546: First release of ImzoKit, the successor of imzo-agnost: desktop E-IMZO, mobile ID-card and e-imzo-server in one typed SDK.

### Patch Changes

- Updated dependencies [15c6933]
- Updated dependencies [ec7e546]
  - @imzokit/gost@0.2.0
  - @imzokit/protocol@0.2.0
  - @imzokit/transport@0.2.0
  - @imzokit/desktop@0.2.0
  - @imzokit/mobile@0.2.0
