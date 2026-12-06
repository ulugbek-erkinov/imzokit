---
title: "Sinov maydoni: test kaliti olish"
description: "E-IMZO integratsiyasini uch bosqichda sinang: kalitsiz demo rejim, test.e-imzo.uz dagi bepul test kaliti va production. ID-karta emulyatori, test VPN va tekshiruv roʻyxati."
---

# Sinov maydoni

Integratsiyani uch bosqichda sinaysiz. Har bosqich oldingisidan haqiqatga yaqinroq; kodingiz oʻzgarmaydi, faqat sozlamalar oʻzgaradi.

| | 1. Demo | 2. Test kaliti | 3. Production |
| --- | --- | --- | --- |
| E-IMZO dasturi | kerak emas (soxta) | kerak | kerak |
| Kalit | 3 ta soxta kalit | bepul test kaliti | foydalanuvchining kaliti |
| e-imzo-server | `npx imzokit mock-server` | test VPN bilan | production VPN bilan |
| API-KEY | kerak emas | `localhost` yoki “Режим разработчика” | domeningiz uchun |
| Imzo kuchi | yoʻq | yoʻq (test CA) | yuridik kuchga ega |

## 1. Demo: hech narsa oʻrnatmasdan

UI va backend mantiqini birinchi kundan qurish uchun.

```sh
npx imzokit mock-server     # soxta e-imzo-server: 127.0.0.1:8080, har qanday imzoni qabul qiladi
```

```ts
// Faqat ishlab chiqishda: soxta E-IMZO va uchta kalit (amaldagi, muddati tugagan, tashkilot)
const options = import.meta.env.DEV
  ? await import('@imzokit/testing').then((m) => m.demoOptions())
  : {};
```

Mock-server istalgan tildagi backend bilan ishlaydi (Python, PHP, Go, Java) va `/backend/*` soʻrovida `Host` yoki `X-Real-IP` sarlavhasi boʻlmasa ogohlantiradi — bu productionda eng koʻp uchraydigan xato.

## 2. Test kaliti: haqiqiy E-IMZO bilan

Endi haqiqiy E-IMZO dasturi va haqiqiy (lekin test) imzo bilan sinaysiz. Kalit bepul, USB token yoki ID-karta kerak emas: E-IMZO ichidagi **ID-karta emulyatori** ishlatiladi.

1. E-IMZO ni oʻrnating: [e-imzo.soliq.uz/download](https://e-imzo.soliq.uz/download).
2. E-IMZO tray menyusi → **Разработка → Эмулятор ID-карты**.
3. Manzil: `wss://test.e-imzo.uz/idcard-emulator`, **Enable** ni belgilang va tasdiqlang. Har yoqishda boʻsh virtual karta yaratiladi.
4. Test kaliti yarating: [test.e-imzo.uz/registrator/public/ckc.html](https://test.e-imzo.uz/registrator/public/ckc.html).
5. Kalit ishlashini rasmiy demo saytda tekshiring: [test.e-imzo.uz/demo](https://test.e-imzo.uz/demo/index.php).
6. Oʻz kompyuteringizda tekshiring:

```sh
npx imzokit doctor     # E-IMZO versiyasi, plaginlar va topilgan kalitlar
```

Sahifangiz `localhost` da ochilsa, API-KEY kerak emas (ImzoKit rasmiy test kalitlarini oʻzi yuboradi). Test domen yoki IP manzilda E-IMZO tray menyusida **“Режим разработчика”** ni yoqing.

Emulyator haqiqiy qurilma oʻrnini bosadi, shuning uchun sahifangiz uni oddiy ID-karta yoki USB token kabi koʻradi: `useKeys()` uni qurilma (`hardware: true`) sifatida qaytaradi, `<imzo-login>` esa roʻyxatda koʻrsatadi. Saytingiz kodida hech narsa oʻzgarmaydi.

::: tip ID-karta orqali mobil oqim
Telefon bilan sinash uchun Android ga **E-IMZO ID-CARD** ilovasini oʻrnating. Rasmiy mobil demo: [test.e-imzo.uz/demo/eimzoidcard](https://test.e-imzo.uz/demo/eimzoidcard/). Oʻz saytingizda sinash uchun e-imzo-server da `mobile.siteId` va doimiy UPLOAD URL kerak (3-bosqich).
:::

### Test kaliti bilan backend

Test imzosini tekshirish uchun e-imzo-server **test VPN** ga ulanadi (`testvpn.e-imzo.uz:2443`) — test va production VPN kalitlari alohida beriladi. Test VPN kalitingiz boʻlmasa, 2-bosqichda ham backend ni `mock-server` ga ulab turing: frontend haqiqiy E-IMZO bilan imzolaydi, backend esa imzoni qabul qiladi.

## 3. Production

Yuridik kuchga ega imzo uchun:

- [ ] **API-KEY** domeningiz uchun (E-IMZO v6 uni oʻzi yuklaydi; eski versiyalar uchun `connectDesktop({ apiKeys })`).
- [ ] **e-imzo-server** — faqat rasmiy kanal orqali, shartnoma asosida beriladi.
- [ ] **Production VPN kaliti** (`vpn.e-imzo.uz:3443`) va uning muddati: `npx imzokit server http://e-imzo-server:8080 --host example.uz`.
- [ ] **SiteID** va doimiy `https://domeningiz/frontend/mobile/upload` (ID-karta oqimi uchun).
- [ ] Backend `Host` (domeningiz) va `X-Real-IP` (foydalanuvchi IP si) ni uzatadi — `imzokit()` buni oʻzi qiladi.
- [ ] `GET /api/health` monitoringga ulangan: e-imzo-server ishlamasa 503 qaytaradi, VPN kaliti tugashiga 30 kundan kam qolganda `warnings` da ogohlantiradi.

Uchala kalitning farqi: [API-KEY, VPN kaliti va SiteID](/start/keys). Server oʻrnatish: [e-imzo-server](/guides/e-imzo-server).

## Manbalar

Test muhiti manzillari rasmiy integratsiya qoʻllanmasidan olingan: [qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc) (1.4-boʻlim “Эмулятор ID-карты”, 0.3-boʻlim “API-KEY, VPN-ключ и SiteID”).
