---
title: "Migrate from imzo-agnost"
description: "Move from imzo-agnost 1.x to ImzoKit step by step: keep working immediately with @imzokit/compat, then switch to the modern API, with an automatic codemod."
---

The imzo-agnost package is now ImzoKit. Existing code keeps working from day one.
1. Swap the import (or run `npx imzokit migrate ./src --write`):

   <<< @/../snippets/code/migrateCompat.diff

2. Console warnings show which calls are deprecated. Update them one at a time:

   <<< @/../snippets/code/migrateModern.ts

3. Remove `sessionManager` and key ids in localStorage: ImzoKit keeps them in memory only (`KeyRing`).
4. Move PKCS#7 verification from the browser to your backend: `server.verifyAttached()`.
<<< @/../snippets/code/migrateCli.sh

## ImzoKit 0.2 to 0.3

| 0.2 | 0.3 |
| --- | --- |
| `key.cert.cn` | `key.name` (upper case) or `key.label` |
| `key.cert.pinfl` | `key.pinfl` |
| `key.cert.uid` | `key.tin`, the person's TIN |
| `key.cert.tin` (was the organisation's TIN!) | `key.organizationTin` |
| `key.cert.organization`, `.title`, `.validTo` | `key.organization`, `key.title`, `key.validTo` |
| `isExpired(key.cert)` | `key.expired` |
| `key.name` (was the file name) | `key.fileName` (deprecated) or `key.locations` |
| `keyRefId(key)`, `keyRefLabel(key)` | `key.id`, `key.label` (the functions still work) |
| `createImzo({ mobile: '/frontend/mobile' })` | Not needed: it is the default. Turn it off with `mobile: false` |
| `useLogin<{ user: Person }>()` | `useLogin()` |
| 5 routes by hand + `imzoFrontendProxy` | `app.use(imzokit({ server, host }))` |
| `error.status === 401` (backend reply) | `error.httpStatus === 401`; for text, `describeError(error)` |

`key.cert`, `key.disk`, `key.path` and `key.alias` stay readable for one minor version (they no longer show in JSON or logs), then go away. **Careful:** in 0.2 `cert.tin` was the organisation's TIN; if you store it, move to `organizationTin`.
