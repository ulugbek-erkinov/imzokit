---
"@imzokit/server": minor
"@imzokit/desktop": minor
"@imzokit/protocol": minor
"@imzokit/core": minor
"@imzokit/elements": minor
"@imzokit/testing": minor
"@imzokit/mobile": minor
"@imzokit/react": minor
"@imzokit/vue": minor
"@imzokit/svelte": minor
"@imzokit/angular": minor
"@imzokit/compat": minor
"imzokit": minor
---

One line per side, clean key data, and fixes for repeated requests.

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
