---
title: "imzo-agnost dan ImzoKit ga oʻtish"
description: "imzo-agnost 1.x dan ImzoKit ga bosqichma-bosqich oʻtish: @imzokit/compat bilan darhol ishlatish, keyin zamonaviy API ga oʻtkazish va avtomatik codemod."
---

imzo-agnost paketi ImzoKit ga aylandi. Eski kod birinchi kundan ishlashda davom etadi.
1. Importni almashtiring (yoki `npx imzokit migrate ./src --write`):

   <<< @/../snippets/code/migrateCompat.diff

2. Konsoldagi ogohlantirishlar qaysi chaqiruvlar eskirganini koʻrsatadi. Ularni bittadan yangilang:

   <<< @/../snippets/code/migrateModern.ts

3. `sessionManager` va localStorage dagi kalit IDlarini olib tashlang: ImzoKit ularni faqat xotirada saqlaydi (`KeyRing`).
4. Brauzerdagi PKCS#7 tekshiruvini backendga oʻtkazing: `server.verifyAttached()`.
<<< @/../snippets/code/migrateCli.sh

## ImzoKit 0.2 dan 0.3 ga

| 0.2 | 0.3 |
| --- | --- |
| `key.cert.cn` | `key.name` (katta harflarda) yoki `key.label` |
| `key.cert.pinfl` | `key.pinfl` |
| `key.cert.uid` | `key.tin` — shaxsning STIR i |
| `key.cert.tin` (tashkilot STIR i edi!) | `key.organizationTin` |
| `key.cert.organization`, `.title`, `.validTo` | `key.organization`, `key.title`, `key.validTo` |
| `isExpired(key.cert)` | `key.expired` |
| `key.name` (fayl nomi edi) | `key.fileName` (eskirgan) yoki `key.locations` |
| `keyRefId(key)`, `keyRefLabel(key)` | `key.id`, `key.label` (funksiyalar ham ishlaydi) |
| `createImzo({ mobile: '/frontend/mobile' })` | Shart emas: standart qiymat. Oʻchirish: `mobile: false` |
| `useLogin<{ user: Person }>()` | `useLogin()` |
| 5 ta route qoʻlda + `imzoFrontendProxy` | `app.use(imzokit({ server, host }))` |
| `error.status === 401` (backend javobi) | `error.httpStatus === 401`, matn uchun `describeError(error)` |

`key.cert`, `key.disk`, `key.path` va `key.alias` bir versiya davomida oʻqiladi (JSON va loglarda koʻrinmaydi), keyin olib tashlanadi. **Diqqat:** 0.2 da `cert.tin` tashkilot STIR i edi; bazaga yozayotgan boʻlsangiz, `organizationTin` ga oʻtkazing.
