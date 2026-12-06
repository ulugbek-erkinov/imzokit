---
title: "Node.js · Express bilan E-IMZO"
description: "Node.js · Express backendida E-IMZO imzosini tekshirish: kirish (challenge), ID-karta, hujjatni tekshirish va e-imzo-server proksi. Toʻliq ishlaydigan misol."
---

# Node.js · Express bilan E-IMZO

`imzokit()` bitta qatorda hamma E-IMZO yoʻllarini ulaydi: `/frontend/*` proksi (faqat ruxsat etilgan yoʻllar), kirish, ID-karta bilan kirish, hujjatni tekshirish va health. Javoblar 200/400/401/503 statuslariga oʻgiriladi, `Host` va `X-Real-IP` avtomatik uzatiladi. Sessiyani `onLogin` da yaratasiz. Yoʻllarni oʻzingiz ulamoqchi boʻlsangiz, `createImzoHandlers` ham bor.

::: tip
Bu kod har bir PR da bir xil kontrakt testidan oʻtadi (`examples/e2e`).
:::

## Oʻrnatish

```sh
npm i @imzokit/server express
```

## Endpointlar

| | |
| --- | --- |
| `GET/POST /frontend/*` | e-imzo-server ga proksi (faqat ruxsat etilganlar) |
| `POST /api/auth/login` | PKCS#7 → `{ user }` |
| `POST /api/auth/mobile` | `{ documentId }` → `{ user }` |
| `POST /api/documents/verify` | `{ document, pkcs7 }` → `{ pkcs7, signers }` |
| `GET /api/health` | `{ ok }` |

## Kod

::: code-group
<<< @/../../../examples/backend/express/src/server.ts{ts} [src/server.ts]
:::

## Demo rejimi (E-IMZO siz)

```sh
npx imzokit mock-server     # soxta e-imzo-server: 127.0.0.1:8080
IMZO_SERVER_URL=http://127.0.0.1:8080 IMZO_HOST=localhost …
```

## Toʻliq misol

[`examples/backend/express`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/backend/express) · Serverni oʻrnatish: [e-imzo-server](/guides/e-imzo-server)
