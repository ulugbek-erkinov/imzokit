---
title: "E-IMZO в Hono"
description: "Проверка подписи E-IMZO на бэкенде Hono: вход по challenge, ID-карта, проверка документа и прокси e-imzo-server. Полный рабочий пример."
---

# E-IMZO в Hono

`createImzoApp()` обслуживает все маршруты E-IMZO одним Fetch-обработчиком: прокси `/frontend/*`, вход, вход по ID-карте, проверку документа и health. Для остальных путей возвращает `undefined`, и ваш роутер продолжает работу. Тот же код работает в Node, Bun, Deno и Cloudflare Workers.

::: tip
Этот код проходит один и тот же контрактный тест в каждом pull request (`examples/e2e`).
:::

## Установка

```sh
npm i @imzokit/server hono @hono/node-server
```

## Эндпоинты

| | |
| --- | --- |
| `GET/POST /frontend/*` | прокси к e-imzo-server (только разрешённые) |
| `POST /api/auth/login` | PKCS#7 → `{ user }` |
| `POST /api/auth/mobile` | `{ documentId }` → `{ user }` |
| `POST /api/documents/verify` | `{ document, pkcs7 }` → `{ pkcs7, signers }` |
| `GET /api/health` | `{ ok }` |

## Код

::: code-group
<<< @/../../../examples/backend/hono/src/app.ts{ts} [src/app.ts]
<<< @/../../../examples/backend/hono/src/server.ts{ts} [src/server.ts]
:::

## Демо-режим (без E-IMZO)

```sh
npx imzokit mock-server     # фиктивный e-imzo-server на 127.0.0.1:8080
IMZO_SERVER_URL=http://127.0.0.1:8080 IMZO_HOST=localhost …
```

## Полный пример

[`examples/backend/hono`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/backend/hono) · Установка e-imzo-server: [e-imzo-server](/ru/guides/e-imzo-server)
