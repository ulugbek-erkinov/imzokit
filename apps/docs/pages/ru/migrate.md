---
title: "Переход с imzo-agnost"
description: "Пошаговый переход с imzo-agnost 1.x на ImzoKit: сразу работает через @imzokit/compat, затем перевод на новый API, плюс автоматический codemod."
---

Пакет imzo-agnost стал ImzoKit. Существующий код продолжает работать с первого дня.
1. Замените импорт (или выполните `npx imzokit migrate ./src --write`):

   <<< @/../snippets/code/migrateCompat.diff

2. Предупреждения в консоли показывают устаревшие вызовы. Обновляйте их по одному:

   <<< @/../snippets/code/migrateModern.ts

3. Уберите `sessionManager` и идентификаторы ключей из localStorage: ImzoKit хранит их только в памяти (`KeyRing`).
4. Перенесите проверку PKCS#7 из браузера на бэкенд: `server.verifyAttached()`.
<<< @/../snippets/code/migrateCli.sh

## ImzoKit 0.2 → 0.3

| 0.2 | 0.3 |
| --- | --- |
| `key.cert.cn` | `key.name` (заглавными) или `key.label` |
| `key.cert.pinfl` | `key.pinfl` |
| `key.cert.uid` | `key.tin` — ИНН физлица |
| `key.cert.tin` (это был ИНН организации!) | `key.organizationTin` |
| `key.cert.organization`, `.title`, `.validTo` | `key.organization`, `key.title`, `key.validTo` |
| `isExpired(key.cert)` | `key.expired` |
| `key.name` (было имя файла) | `key.fileName` (устарело) или `key.locations` |
| `keyRefId(key)`, `keyRefLabel(key)` | `key.id`, `key.label` (функции тоже работают) |
| `createImzo({ mobile: '/frontend/mobile' })` | Не нужно: это значение по умолчанию. Отключить: `mobile: false` |
| `useLogin<{ user: Person }>()` | `useLogin()` |
| 5 маршрутов вручную + `imzoFrontendProxy` | `app.use(imzokit({ server, host }))` |
| `error.status === 401` (ответ бэкенда) | `error.httpStatus === 401`; текст — `describeError(error)` |

`key.cert`, `key.disk`, `key.path` и `key.alias` читаются ещё одну минорную версию (в JSON и логах их больше нет), затем будут удалены. **Внимание:** в 0.2 `cert.tin` был ИНН организации; если вы его сохраняете, переходите на `organizationTin`.
