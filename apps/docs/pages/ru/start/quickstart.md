---
title: "Быстрый старт"
description: "Вход через E-IMZO за 3 шага: одна строка на бэкенде, один тег или хук на фронтенде. Начните в демо-режиме, без E-IMZO и без ключа."
---

# Быстрый старт

Две части. **Фронтенд** подписывает через E-IMZO на компьютере пользователя (или ID-картой в телефоне). **Бэкенд** проверяет подпись через e-imzo-server. Браузер никогда не обращается к e-imzo-server напрямую.

```
Браузер ──► ваш бэкенд ──► e-imzo-server ──► vpn.e-imzo.uz
  ▲  imzokit()                    (на вашем сервере)
  └── E-IMZO (127.0.0.1) или телефон (ID-карта)
```

## 1. Бэкенд: одна строка

```sh
npm i @imzokit/server
```

::: code-group

```ts [Express]
import express from 'express';
import { imzokit } from '@imzokit/server/express';

const app = express();
app.use(
  imzokit({
    server: 'http://127.0.0.1:8080', // e-imzo-server
    host: 'example.uz',              // домен, на который выдан API-KEY
    onLogin: (user, req: express.Request) => {
      // user: { name, pinfl, tin, organization, organizationTin, title }
      req.session.user = user;        // здесь создайте сессию
    },
  }),
);
app.listen(3000);
```

```ts [Hono · Next.js · Bun · Workers]
import { createImzoApp } from '@imzokit/server';

const imzo = createImzoApp({ server: 'http://127.0.0.1:8080', host: 'example.uz' });

// Hono
app.use(async (c, next) => (await imzo.fetch(c.req.raw)) ?? next());

// Next.js: app/frontend/[...path]/route.ts и app/api/[...path]/route.ts
const handle = async (r: Request) => (await imzo.fetch(r)) ?? new Response(null, { status: 404 });
export { handle as GET, handle as POST };
```

:::

Эта строка подключает:

| Маршрут | Что делает |
| --- | --- |
| `/frontend/*` | прокси к e-imzo-server (только разрешённые маршруты, `/backend/*` никогда) |
| `POST /api/auth/login` | вход по ключу → `{ user }` |
| `POST /api/auth/mobile` | вход по ID-карте → `{ user }` |
| `POST /api/documents/verify` | проверка подписанного документа → `{ pkcs7, signers }` |
| `GET /api/health` | состояние e-imzo-server и VPN-ключа |

Python, PHP, Go и Java: [примеры бэкендов](/ru/examples/).

## 2. Фронтенд: один тег или хук

::: code-group

```html [Любая страница (HTML, PHP, Django)]
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="ru"></imzo-login>

<script>
  document.querySelector('imzo-login').addEventListener('imzo-login', (e) => {
    location.assign('/cabinet'); // e.detail.user — кто вошёл
  });
</script>
```

```tsx [React]
import { describeError, describeStatus, ImzoProvider, useImzo, useKeys, useLogin } from '@imzokit/react';

function Login() {
  const imzo = useImzo();
  const { keys } = useKeys();      // [{ id, label, name, pinfl, validTo, expired, … }]
  const login = useLogin();        // результат: { user: Person }
  const status = describeStatus(imzo);

  return (
    <>
      <p>{status.text} {status.action && <a href={status.action.href}>{status.action.label}</a>}</p>
      {keys.filter((k) => !k.expired).map((k) => (
        <button key={k.id} onClick={() => login.run(k)}>{k.label}</button>
      ))}
      <button onClick={() => login.run('mobile')}>Приложение E-IMZO (ID-карта)</button>
      {login.prompt?.type === 'qr' && <div dangerouslySetInnerHTML={{ __html: login.prompt.svg }} />}
      {login.error && <p role="alert">{describeError(login.error)}</p>}
      {login.result && <p>Добро пожаловать, {login.result.user.name}</p>}
    </>
  );
}

export const App = () => <ImzoProvider><Login /></ImzoProvider>;
```

```ts [Vue · Angular · Svelte]
// Vue:     app.use(createImzoPlugin());   useKeys(), useLogin()      — @imzokit/vue
// Angular: provideImzo()                  injectKeys(), injectLogin() — @imzokit/angular
// Svelte:  const imzo = imzoStore();      keysStore(), loginStore()   — @imzokit/svelte
// Те же имена и результаты, что в React. Полные примеры: /ru/frameworks/vue, /ru/frameworks/angular, /ru/frameworks/svelte
```

:::

`<imzo-login>` сам показывает всё: состояние E-IMZO (если не установлен, ссылку на скачивание), список ключей, QR-код для ID-карты и понятный текст ошибки. Хуки нужны, чтобы собрать свой дизайн.

## 3. Запуск без E-IMZO и без ключа

Ещё нет E-IMZO, VPN-ключа или API-KEY? В демо-режиме всё можно прокликать прямо сейчас:

```sh
npx imzokit mock-server            # поддельный e-imzo-server на 127.0.0.1:8080
```

На фронтенде включайте поддельный E-IMZO только в разработке:

```ts
const options = import.meta.env.DEV
  ? await import('@imzokit/testing').then((m) => m.demoOptions())
  : {};
// <ImzoProvider options={options}> · createImzoPlugin(options) · configureImzo(options)
```

Появятся три тестовых ключа (действующий, истёкший и ключ организации), а сценарий с ID-картой завершится за несколько секунд.

## Что дальше

1. **Проверка с настоящим E-IMZO** и бесплатным тестовым ключом: [Песочница](/ru/guides/sandbox).
2. **Продакшн**: API-KEY, VPN-ключ и SiteID: [Установка e-imzo-server](/ru/guides/e-imzo-server).
3. **Переходите с официального PHP-демо?** [С официального демо на ImzoKit](/ru/guides/from-official-demo).

Что работает на вашем компьютере: `npx imzokit doctor`.
