---
title: "С официального PHP-демо на ImzoKit"
description: "Перенос кода из test.e-imzo.uz/demo (e-imzo.js, e-imzo-client.js, auth.php) на ImzoKit: замена каждого вызова EIMZOClient и пошаговый план."
---

# С официального PHP-демо на ImzoKit

Многие сайты начинали интеграцию E-IMZO с копирования официального демо ([test.e-imzo.uz/demo](https://test.e-imzo.uz/demo/), исходники: [qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc/tree/master/example.uz/php/demo)): `e-imzo.js`, `e-imzo-client.js`, `micro-ajax.js`, `auth.php`, `verify.php`. Здесь показано, чем заменяется каждая часть в ImzoKit.

## Что меняется

| Официальное демо | ImzoKit |
| --- | --- |
| Колбэки (`success`, `fail`) | `async`/`await` или хуки React/Vue/Angular/Svelte |
| WebSocket `CAPIWS` открываете сами | Подключение, версия и плагины — автоматически; расширение E-IMZO для браузера тоже поддерживается |
| `keyId` храните сами | Загруженный ключ живёт в памяти страницы и сам перезагружается через 24 часа |
| `curl` + `Host` + `X-Real-IP` в `auth.php` | `app.use(imzokit({...}))`, заголовки — автоматически |
| Сбой VPN может выглядеть как «неверная подпись» | Статус `-1` — всегда 503 («временно недоступно»), никогда не «неверная подпись» |
| Сообщения только на русском | `describeStatus()` и `describeError()` на узбекском, русском и английском |

## Вызов за вызовом

| `e-imzo-client.js` | ImzoKit |
| --- | --- |
| `EIMZOClient.API_KEYS = [...]`, `installApiKeys()` | Не нужно: E-IMZO v6 сам загружает ключ для домена. Старые версии: `createImzo({ desktop: { apiKeys: { 'example.uz': 'KEY' } } })` |
| `checkVersion(success, fail)` | `const s = await store.connect()` → `s.version`, `s.desktop` (`'not-installed'`, `'outdated'`, …) |
| `listAllUserKeys(idGen, uiGen, success, fail)` | `useKeys().keys` или `await store.refreshKeys()` |
| `idCardIsPLuggedIn()`, `isBAIKTokenPLuggedIn()`, `isCKCPLuggedIn()` | Есть ли в списке ключей элемент с `kind: 'idcard' \| 'baikey' \| 'ckc'` |
| `loadKey(item, success, fail)` | Не нужно: `sign()` сам загружает ключ и переиспользует его |
| `createPkcs7(id, data, null, success, fail, detached)` | `await store.sign(key, data, { detached })` → `{ pkcs7 }` (Base64 — автоматически) |
| `getChallenge()` + `createPkcs7()` + `microAjax('auth.php')` | `useLogin().run(key)` или `createLogin(store)(key)` |
| `microAjax('/frontend/timestamp/pkcs7')` + `verify.php` | `verifyDocument(data, pkcs7)` + `imzokit()` на бэкенде |
| `eimzoidcard/js/e-imzo-mobile.js` (QR, `makeQRCode`) | `useLogin().run('mobile')` → `prompt.svg` (QR) или `prompt.url` (на телефоне) |

### Поля ключа

| Официальное демо (`item`) | ImzoKit (`key`) |
| --- | --- |
| `CN` | `key.name` (заглавными, совпадает с `user.name` на бэкенде) или `key.label` (для показа) |
| `PINFL` | `key.pinfl` |
| `UID` | `key.tin` — ИНН физлица |
| `TIN` (= `INN`, иначе `UID`) | `key.organizationTin ?? key.tin` |
| `O`, `T` | `key.organization`, `key.title` |
| `serialNumber`, `validFrom`, `validTo` | `key.serialNumber`, `key.validFrom`, `key.validTo` (`Date`) |
| `expired` считаете сами | `key.expired` |
| `disk`, `path`, `name`, `alias` | Не нужны; где лежит файл: `key.locations` |

Внимание: в официальном демо `TIN` у ключа организации — ИНН организации, а у личного ключа — ИНН физлица. ImzoKit их разделяет: `tin` — всегда физлицо, `organizationTin` — всегда организация.

## По шагам

**1. Сначала ничего не ломаем.** `@imzokit/compat` выполняет вызовы `EIMZOClient` и `CAPIWS` из демо под теми же именами:

```js
import { CAPIWS, EIMZOClient } from '@imzokit/compat';
// старый код: EIMZOClient.listAllUserKeys(...), EIMZOClient.createPkcs7(...) работает без изменений
```

Каждый старый вызов один раз пишет в консоль, на что его заменить.

**2. Бэкенд.** Замените `auth.php` и `verify.php` одной строкой (`imzokit()` в Node.js, [`EimzoServer.php`](/ru/frameworks/laravel) в PHP). Маршруты `/frontend/*`, которые видит браузер, остаются как в демо; вместо `auth.php` фронтенд теперь обращается к `POST /api/auth/login` (`createLogin` делает это сам).

**3. Фронтенд.** Переводите страницы по одной на `<imzo-login>` или хук вашего фреймворка ([Быстрый старт](/ru/start/quickstart)).

**4. Уборка.** Удалите `e-imzo.js`, `e-imzo-client.js`, `micro-ajax.js` и `@imzokit/compat`.

## До и после

::: code-group

```js [Стиль официального демо (сокращённо)]
EIMZOClient.checkVersion(function (major, minor) {
  EIMZOClient.installApiKeys(function () {
    EIMZOClient.listAllUserKeys(
      function (o, i) { return 'itm-' + o.serialNumber + '_' + i; },
      function (itemId, v) { /* создать <option> */ },
      function (items, firstId) { /* показать список */ },
      function (e, r) { alert(r); },
    );
  }, function (e, r) { alert(r); });
}, function (e, r) { alert(r); });

// Кнопка «Войти»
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
<imzo-login lang="ru"></imzo-login>
<script>
  document.querySelector('imzo-login')
    .addEventListener('imzo-login', () => location.assign('/cabinet.php'));
</script>
```

:::
