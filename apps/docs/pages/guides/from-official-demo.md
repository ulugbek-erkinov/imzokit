---
title: "Rasmiy PHP demodan ImzoKit ga"
description: "test.e-imzo.uz/demo dagi e-imzo.js, e-imzo-client.js va auth.php kodini ImzoKit ga koʻchirish: har bir EIMZOClient chaqiruvining oʻrnini bosuvchi qator va bosqichma-bosqich reja."
---

# Rasmiy PHP demodan ImzoKit ga

Koʻp saytlar E-IMZO integratsiyasini rasmiy demodan ([test.e-imzo.uz/demo](https://test.e-imzo.uz/demo/), manba: [qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc/tree/master/example.uz/php/demo)) nusxa olib boshlagan: `e-imzo.js`, `e-imzo-client.js`, `micro-ajax.js`, `auth.php`, `verify.php`. Bu sahifa har bir qismning ImzoKit dagi oʻrnini koʻrsatadi.

## Nima oʻzgaradi

| Rasmiy demo | ImzoKit |
| --- | --- |
| Callback lar (`success`, `fail`) | `async`/`await` yoki React/Vue/Angular/Svelte hooklari |
| `CAPIWS` WebSocket ni oʻzingiz ochasiz | Ulanish, versiya va plaginlar avtomatik; E-IMZO kengaytmasi ham qoʻllanadi |
| `keyId` ni oʻzingiz saqlaysiz | Yuklangan kalit sahifa davomida xotirada qoladi, 24 soatdan keyin oʻzi qayta yuklanadi |
| `auth.php` da `curl` + `Host` + `X-Real-IP` | `app.use(imzokit({...}))` — sarlavhalar avtomatik |
| VPN uzilsa “imzo notoʻgʻri” deb chiqishi mumkin | Status `-1` har doim 503 (“xizmat vaqtincha ishlamayapti”), hech qachon “notoʻgʻri imzo” emas |
| Faqat ruscha xabarlar | Oʻzbek, rus va ingliz tilida `describeStatus()`, `describeError()` |

## Chaqiruvlar jadvali

| `e-imzo-client.js` | ImzoKit |
| --- | --- |
| `EIMZOClient.API_KEYS = [...]`, `installApiKeys()` | Kerak emas: E-IMZO v6 domen boʻyicha oʻzi yuklaydi. Eski versiyalar: `createImzo({ desktop: { apiKeys: { 'example.uz': 'KEY' } } })` |
| `checkVersion(success, fail)` | `const s = await store.connect()` → `s.version`, `s.desktop` (`'not-installed'`, `'outdated'`, …) |
| `listAllUserKeys(idGen, uiGen, success, fail)` | `useKeys().keys` yoki `await store.refreshKeys()` |
| `idCardIsPLuggedIn()`, `isBAIKTokenPLuggedIn()`, `isCKCPLuggedIn()` | Kalitlar roʻyxatida `kind: 'idcard' \| 'baikey' \| 'ckc'` boʻlgan element bor-yoʻqligi |
| `loadKey(item, success, fail)` | Kerak emas: `sign()` kalitni oʻzi yuklaydi va qayta ishlatadi |
| `createPkcs7(id, data, null, success, fail, detached)` | `await store.sign(key, data, { detached })` → `{ pkcs7 }` (Base64 ni oʻzi qiladi) |
| `getChallenge()` + `createPkcs7()` + `microAjax('auth.php')` | `useLogin().run(key)` yoki `createLogin(store)(key)` |
| `microAjax('/frontend/timestamp/pkcs7')` + `verify.php` | `verifyDocument(data, pkcs7)` + backend `imzokit()` |
| `eimzoidcard/js/e-imzo-mobile.js` (QR, `makeQRCode`) | `useLogin().run('mobile')` → `prompt.svg` (QR) yoki `prompt.url` (telefonda) |

### Kalit maydonlari

| Rasmiy demo (`item`) | ImzoKit (`key`) |
| --- | --- |
| `CN` | `key.name` (katta harflarda, backend dagi `user.name` bilan bir xil) yoki `key.label` (koʻrsatish uchun) |
| `PINFL` | `key.pinfl` |
| `UID` | `key.tin` — shaxsning STIR i |
| `TIN` (= `INN`, boʻlmasa `UID`) | `key.organizationTin ?? key.tin` |
| `O`, `T` | `key.organization`, `key.title` |
| `serialNumber`, `validFrom`, `validTo` | `key.serialNumber`, `key.validFrom`, `key.validTo` (`Date`) |
| `expired` ni oʻzingiz hisoblaysiz | `key.expired` |
| `disk`, `path`, `name`, `alias` | Kerak emas; fayl qayerdaligi: `key.locations` |

Diqqat: rasmiy demoda `TIN` tashkilot kalitida tashkilot STIR i, jismoniy shaxs kalitida esa shaxsning STIR i boʻladi. ImzoKit ularni ajratadi: `tin` — har doim shaxs, `organizationTin` — har doim tashkilot.

## Bosqichma-bosqich oʻtish

**1. Avval hech narsani buzmasdan.** `@imzokit/compat` rasmiy demodagi `EIMZOClient` va `CAPIWS` chaqiruvlarini oʻsha nomlar bilan bajaradi:

```js
import { CAPIWS, EIMZOClient } from '@imzokit/compat';
// eski kod: EIMZOClient.listAllUserKeys(...), EIMZOClient.createPkcs7(...) — oʻzgarishsiz ishlaydi
```

Har bir eski chaqiruv konsolga bir marta “nimaga almashtirish kerak” degan eslatma yozadi.

**2. Backend.** `auth.php` va `verify.php` ni bitta qator bilan almashtiring (Node.js da `imzokit()`, PHP da [`EimzoServer.php`](/frameworks/laravel)). Brauzer koʻradigan `/frontend/*` yoʻllari rasmiy demodagidek qoladi; eski `auth.php` oʻrniga frontend endi `POST /api/auth/login` ga murojaat qiladi (`createLogin` buni oʻzi qiladi).

**3. Frontend.** Sahifalarni birma-bir `<imzo-login>` ga yoki freymvorkingiz hookiga oʻtkazing ([Tezkor start](/start/quickstart)).

**4. Tozalash.** `e-imzo.js`, `e-imzo-client.js`, `micro-ajax.js` va `@imzokit/compat` ni olib tashlang.

## Oldin va keyin

::: code-group

```js [Rasmiy demo uslubi (qisqartirilgan)]
EIMZOClient.checkVersion(function (major, minor) {
  EIMZOClient.installApiKeys(function () {
    EIMZOClient.listAllUserKeys(
      function (o, i) { return 'itm-' + o.serialNumber + '_' + i; },
      function (itemId, v) { /* <option> yaratish */ },
      function (items, firstId) { /* roʻyxatni koʻrsatish */ },
      function (e, r) { alert(r); },
    );
  }, function (e, r) { alert(r); });
}, function (e, r) { alert(r); });

// "Kirish" tugmasi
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
<imzo-login lang="uz"></imzo-login>
<script>
  document.querySelector('imzo-login')
    .addEventListener('imzo-login', () => location.assign('/cabinet.php'));
</script>
```

:::
