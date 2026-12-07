---
title: "From the official PHP demo to ImzoKit"
description: "Move code from test.e-imzo.uz/demo (e-imzo.js, e-imzo-client.js, auth.php) to ImzoKit: the replacement for every EIMZOClient call and a step-by-step plan."
---

# From the official PHP demo to ImzoKit

Many sites started their E-IMZO integration by copying the official demo ([test.e-imzo.uz/demo](https://test.e-imzo.uz/demo/), source: [qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc/tree/master/example.uz/php/demo)): `e-imzo.js`, `e-imzo-client.js`, `micro-ajax.js`, `auth.php`, `verify.php`. This page shows where each part goes in ImzoKit.

## What changes

| Official demo | ImzoKit |
| --- | --- |
| Callbacks (`success`, `fail`) | `async`/`await`, or React/Vue/Angular/Svelte hooks |
| You open the `CAPIWS` WebSocket | Connection, version and plugins are automatic; the E-IMZO browser extension works too |
| You keep the `keyId` | A loaded key stays in memory for the page and is reloaded by itself after 24 hours |
| `curl` + `Host` + `X-Real-IP` in `auth.php` | `app.use(imzokit({...}))`; the headers are automatic |
| A VPN outage can look like “invalid signature” | Status `-1` is always 503 (“temporarily unavailable”), never an invalid signature |
| Russian messages only | `describeStatus()` and `describeError()` in Uzbek, Russian and English |

## Call by call

| `e-imzo-client.js` | ImzoKit |
| --- | --- |
| `EIMZOClient.API_KEYS = [...]`, `installApiKeys()` | Not needed: E-IMZO v6 loads the key for the domain itself. Older versions: `createImzo({ desktop: { apiKeys: { 'example.uz': 'KEY' } } })` |
| `checkVersion(success, fail)` | `const s = await store.connect()` → `s.version`, `s.desktop` (`'not-installed'`, `'outdated'`, …) |
| `listAllUserKeys(idGen, uiGen, success, fail)` | `useKeys().keys` or `await store.refreshKeys()` |
| `idCardIsPLuggedIn()`, `isBAIKTokenPLuggedIn()`, `isCKCPLuggedIn()` | Whether the key list has an item with `kind: 'idcard' \| 'baikey' \| 'ckc'` |
| `loadKey(item, success, fail)` | Not needed: `sign()` loads the key and reuses it |
| `createPkcs7(id, data, null, success, fail, detached)` | `await store.sign(key, data, { detached })` → `{ pkcs7 }` (Base64 is handled for you) |
| `getChallenge()` + `createPkcs7()` + `microAjax('auth.php')` | `useLogin().run(key)` or `createLogin(store)(key)` |
| `microAjax('/frontend/timestamp/pkcs7')` + `verify.php` | `verifyDocument(data, pkcs7)` + `imzokit()` on the backend |
| `eimzoidcard/js/e-imzo-mobile.js` (QR, `makeQRCode`) | `useLogin().run('mobile')` → `prompt.svg` (QR) or `prompt.url` (on phones) |

### Key fields

| Official demo (`item`) | ImzoKit (`key`) |
| --- | --- |
| `CN` | `key.name` (upper case, equal to `user.name` on the backend) or `key.label` (for display) |
| `PINFL` | `key.pinfl` |
| `UID` | `key.tin`, the person's TIN |
| `TIN` (= `INN`, else `UID`) | `key.organizationTin ?? key.tin` |
| `O`, `T` | `key.organization`, `key.title` |
| `serialNumber`, `validFrom`, `validTo` | `key.serialNumber`, `key.validFrom`, `key.validTo` (`Date`) |
| you compute `expired` | `key.expired` |
| `disk`, `path`, `name`, `alias` | Not needed; where the file is: `key.locations` |

Careful: in the official demo `TIN` is the organisation's TIN on an organisation key and the person's TIN on a personal key. ImzoKit keeps them apart: `tin` is always the person, `organizationTin` always the organisation.

## Step by step

**1. Break nothing first.** `@imzokit/compat` runs the demo's `EIMZOClient` and `CAPIWS` calls under the same names:

```js
import { CAPIWS, EIMZOClient } from '@imzokit/compat';
// old code: EIMZOClient.listAllUserKeys(...), EIMZOClient.createPkcs7(...) works unchanged
```

Each old call logs one console note saying what to replace it with.

**2. Backend.** Replace `auth.php` and `verify.php` with one line (`imzokit()` in Node.js, [`EimzoServer.php`](/en/frameworks/laravel) in PHP). The `/frontend/*` routes the browser sees stay as in the demo; instead of `auth.php` the frontend now calls `POST /api/auth/login` (`createLogin` does this for you).

**3. Frontend.** Move pages one at a time to `<imzo-login>` or your framework's hook ([Quick start](/en/start/quickstart)).

**4. Clean up.** Remove `e-imzo.js`, `e-imzo-client.js`, `micro-ajax.js` and `@imzokit/compat`.

## Before and after

::: code-group

```js [Official demo style (shortened)]
EIMZOClient.checkVersion(function (major, minor) {
  EIMZOClient.installApiKeys(function () {
    EIMZOClient.listAllUserKeys(
      function (o, i) { return 'itm-' + o.serialNumber + '_' + i; },
      function (itemId, v) { /* build an <option> */ },
      function (items, firstId) { /* show the list */ },
      function (e, r) { alert(r); },
    );
  }, function (e, r) { alert(r); });
}, function (e, r) { alert(r); });

// "Sign in" button
EIMZOClient.loadKey(vo, function (id) {
  microAjax('/frontend/challenge', function (data) {
    var challenge = JSON.parse(data).challenge;
    EIMZOClient.createPkcs7(id, challenge, null, function (pkcs7) {
      microAjax('auth.php', function (data) { /* ... */ }, 'keyId=' + id + '&pkcs7=' + pkcs7);
    }, function (e, r) { alert(r); });
  });
}, function (e, r) { alert(r); });
```

```html [ImzoKit]
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>
<imzo-login lang="en"></imzo-login>
<script>
  document.querySelector('imzo-login')
    .addEventListener('imzo-login', () => location.assign('/cabinet.php'));
</script>
```

:::
