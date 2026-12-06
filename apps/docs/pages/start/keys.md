---
title: "API-KEY, VPN kaliti va SiteID"
description: "E-IMZO dagi uchta kalit: API-KEY (brauzer → E-IMZO), VPN kaliti (e-imzo-server → vpn.e-imzo.uz) va SiteID (ID-karta mobil oqimi). Qaysi biri qachon kerak."
---
Bu uchtasi har xil narsa va ularning hech biri foydalanuvchining ERI kaliti emas.

| | API-KEY | VPN kaliti | SiteID |
| --- | --- | --- | --- |
| Nima | Domenga bogʻlangan satr | `*.key` fayl va paroli, truststore bilan | Axborot tizimining qisqa identifikatori |
| Nima uchun | Shu domendagi sahifaga mahalliy E-IMZO ni chaqirishga ruxsat beradi | e-imzo-server ga `vpn.e-imzo.uz` orqali sertifikat holati va vaqt tamgʻasini olishga ruxsat beradi | E-IMZO ID-CARD tizimiga PKCS#7 ni qaysi UPLOAD URL ga yuborishni aytadi |
| Qayerda | Brauzer → E-IMZO | e-imzo-server → VPN | Faqat mobil oqim |
| ImzoKit da | `connectDesktop({ apiKeys })`, faqat E-IMZO 6 dan eski versiyalarda yuboriladi | `config.properties` | `mobile.siteId` |

API-KEY va VPN kalitini NIC NT beradi. E-IMZO v6 sahifa domeni boʻyicha API-KEY ni oʻzi yuklaydi. `localhost` va `127.0.0.1` uchun ochiq test kalitlari ImzoKit ichida bor. Test domenlarida E-IMZO tray menyusidagi “Dasturchi rejimi” ni yoqing.

## Kalit obyekti (`KeyRef`)

`useKeys()`, `store.refreshKeys()` va `<imzo-login>` kalitlarni bitta tekis obyekt sifatida beradi. Maydon nomlari backend dagi `Person` bilan bir xil, shuning uchun `tin` brauzerda ham, serverda ham bir narsani anglatadi.

| Maydon | Misol | Izoh |
| --- | --- | --- |
| `id` | `"pfx:7700001"` | Barqaror; React `key` yoki `<option value>` uchun |
| `kind` | `"pfx"` | `pfx`, `ytks`, `idcard`, `baikey`, `ckc`, `uzgrd`, `ftjc` |
| `label` | `"Ivanov Ivan"` | Roʻyxatda koʻrsatish uchun; qurilmalarda `"ID-karta"` |
| `name` | `"IVANOV IVAN"` | Egasi (CN), backend dagi `user.name` bilan bir xil |
| `pinfl` | `"30000000000000"` | JShShIR |
| `tin` | `"400000000"` | Shaxsning STIR i |
| `organization`, `organizationTin`, `title` | | Tashkilot kalitlarida |
| `serialNumber`, `validFrom`, `validTo` | | `validTo` — `Date` |
| `expired` | `false` | Muddati tugaganmi |
| `hardware` | `false` | ID-karta, token yoki smart-karta |
| `locations` | `["C:\\DSKEYS\\DS123.pfx"]` | Bir fayl bir necha diskda boʻlsa, roʻyxatda bir marta, hamma joyi shu yerda |

Obyekt muzlatilgan (`Object.freeze`) va loglash uchun xavfsiz: unda maxfiy narsa yoʻq. Tanlovni saqlash uchun `id` ni saqlang va keyin roʻyxatdan qayta toping.
