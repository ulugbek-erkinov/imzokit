---
title: "Errors and status codes"
description: "ImzoError codes and e-imzo-server status codes (-1, -10, -20, -99...): what they mean and how to handle them."
---

Every failure is an `ImzoError` with a stable `code`.

| code | Meaning |
| --- | --- |
| `NOT_RUNNING` | E-IMZO is not installed or not running |
| `PERMISSION_DENIED` | The browser blocked 127.0.0.1 (Local Network Access) |
| `OUTDATED` | E-IMZO is older than required |
| `API_KEY_REJECTED` | The API-KEY for this domain was rejected |
| `PLUGIN_UNAVAILABLE` | This E-IMZO does not offer the plugin or method |
| `EIMZO_FAILED` | E-IMZO answered `success: false`; the text is in `reason` |
| `TIMEOUT` | The call timed out |
| `ABORTED` | Cancelled through an AbortSignal |
| `NETWORK` | HTTP request to e-imzo-server or your proxy failed |
| `SERVER_STATUS` | e-imzo-server returned a failure status (in `status`) |
| `MOBILE_EXPIRED` | The phone did not sign in time |
| `DOCUMENT_MISMATCH` | Signatures cover different documents |
| `BACKEND_IN_BROWSER` | `@imzokit/server` was imported into browser code |


## Messages for users

Do not show error codes to users. `describeError()` turns any error (including backend replies 401, 429 and 503) into a plain sentence; `describeStatus()` describes the connection state (E-IMZO missing, access blocked, …) with a link when there is something to do.

```ts
import { describeError, describeStatus } from '@imzokit/react'; // or /vue, /angular, /svelte, /core

const status = describeStatus(useImzo(), 'en');   // { text, tone, action? }
describeError(login.error, 'en');                 // "Signature rejected: the certificate is invalid…"
```

Uzbek is the default language; pass `'ru'` or `'en'`. The technical detail stays in `error.reason` (E-IMZO's or e-imzo-server's own text), and the HTTP status of your backend's reply in `error.httpStatus`.

## e-imzo-server status codes

Never show an `infrastructure` status to the user as an invalid signature.

<!--@include: @/../snippets/status-tables.md-->
