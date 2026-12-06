---
title: "Tezkor start"
description: "E-IMZO bilan kirishni 3 qadamda ulang: backend bitta qator, frontend bitta teg yoki hook. E-IMZO va kalitsiz demo rejim bilan boshlang."
---

# Tezkor start

Ikki qism bor. **Frontend** foydalanuvchi kompyuteridagi E-IMZO (yoki telefondagi ID-karta) bilan imzolaydi. **Backend** esa imzoni e-imzo-server orqali tekshiradi. Brauzer e-imzo-server ga toʻgʻridan-toʻgʻri murojaat qilmaydi.

```
Brauzer ──► sizning backend ──► e-imzo-server ──► vpn.e-imzo.uz
  ▲  imzokit()                    (sizning serveringizda)
  └── E-IMZO (127.0.0.1) yoki telefon (ID-karta)
```

## 1. Backend: bitta qator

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
    host: 'example.uz',              // API-KEY berilgan domeningiz
    onLogin: (user, req: express.Request) => {
      // user: { name, pinfl, tin, organization, organizationTin, title }
      req.session.user = user;        // sessiyani shu yerda yarating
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

// Next.js: app/frontend/[...path]/route.ts va app/api/[...path]/route.ts
const handle = async (r: Request) => (await imzo.fetch(r)) ?? new Response(null, { status: 404 });
export { handle as GET, handle as POST };
```

:::

Shu bitta qator quyidagilarni ulaydi:

| Yoʻl | Vazifasi |
| --- | --- |
| `/frontend/*` | e-imzo-server ga proksi (faqat ruxsat etilgan yoʻllar, `/backend/*` hech qachon) |
| `POST /api/auth/login` | kalit bilan kirish → `{ user }` |
| `POST /api/auth/mobile` | ID-karta bilan kirish → `{ user }` |
| `POST /api/documents/verify` | imzolangan hujjatni tekshirish → `{ pkcs7, signers }` |
| `GET /api/health` | e-imzo-server va VPN kaliti holati |

Python, PHP, Go va Java uchun: [Backend misollari](/examples/).

## 2. Frontend: bitta teg yoki hook

::: code-group

```html [Istalgan sahifa (HTML, PHP, Django)]
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="uz"></imzo-login>

<script>
  document.querySelector('imzo-login').addEventListener('imzo-login', (e) => {
    location.assign('/cabinet'); // e.detail.user — kim kirdi
  });
</script>
```

```tsx [React]
import { describeError, describeStatus, ImzoProvider, useImzo, useKeys, useLogin } from '@imzokit/react';

function Login() {
  const imzo = useImzo();
  const { keys } = useKeys();      // [{ id, label, name, pinfl, validTo, expired, … }]
  const login = useLogin();        // natija: { user: Person }
  const status = describeStatus(imzo);

  return (
    <>
      <p>{status.text} {status.action && <a href={status.action.href}>{status.action.label}</a>}</p>
      {keys.filter((k) => !k.expired).map((k) => (
        <button key={k.id} onClick={() => login.run(k)}>{k.label}</button>
      ))}
      <button onClick={() => login.run('mobile')}>E-IMZO ilovasi (ID-karta)</button>
      {login.prompt?.type === 'qr' && <div dangerouslySetInnerHTML={{ __html: login.prompt.svg }} />}
      {login.error && <p role="alert">{describeError(login.error)}</p>}
      {login.result && <p>Xush kelibsiz, {login.result.user.name}</p>}
    </>
  );
}

export const App = () => <ImzoProvider><Login /></ImzoProvider>;
```

```ts [Vue · Angular · Svelte]
// Vue:     app.use(createImzoPlugin());   useKeys(), useLogin()      — @imzokit/vue
// Angular: provideImzo()                  injectKeys(), injectLogin() — @imzokit/angular
// Svelte:  const imzo = imzoStore();      keysStore(), loginStore()   — @imzokit/svelte
// Nomlar va natijalar React bilan bir xil. Toʻliq misollar: /frameworks/vue, /frameworks/angular, /frameworks/svelte
```

:::

`<imzo-login>` hamma narsani oʻzi koʻrsatadi: E-IMZO holati (oʻrnatilmagan boʻlsa — yuklab olish havolasi), kalitlar roʻyxati, ID-karta uchun QR kod va tushunarli xato matni. Hooklar esa oʻz dizayningizni qurish uchun.

## 3. Ishga tushiring: E-IMZO va kalitsiz

Hali E-IMZO, VPN kaliti yoki API-KEY yoʻqmi? Demo rejimda hammasini hoziroq bosib koʻrish mumkin:

```sh
npx imzokit mock-server            # soxta e-imzo-server: 127.0.0.1:8080
```

Frontendda soxta E-IMZO ni faqat ishlab chiqishda yoqing:

```ts
const options = import.meta.env.DEV
  ? await import('@imzokit/testing').then((m) => m.demoOptions())
  : {};
// <ImzoProvider options={options}> · createImzoPlugin(options) · configureImzo(options)
```

Uchta test kaliti chiqadi (amaldagi, muddati tugagan va tashkilot kaliti), ID-karta oqimi esa bir necha soniyada tugaydi.

## Keyingi qadam

1. **Haqiqiy E-IMZO bilan sinash** — bepul test kaliti: [Sinov maydoni](/guides/sandbox).
2. **Production** — API-KEY, VPN kaliti va SiteID: [e-imzo-server oʻrnatish](/guides/e-imzo-server).
3. **Rasmiy PHP demodan oʻtyapsizmi?** [Rasmiy demodan ImzoKit ga](/guides/from-official-demo).

Kompyuteringizda nima ishlayotganini tekshirish: `npx imzokit doctor`.
