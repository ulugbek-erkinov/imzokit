---
title: "Web Components (CDN) bilan E-IMZO"
description: "Web Components (CDN) ilovasida E-IMZO elektron imzosi: kalit bilan kirish, ID-karta (QR), hujjat imzolash va backendda tekshirish. Toʻliq ishlaydigan misol."
---

# Web Components (CDN) bilan E-IMZO

Bitta `<script>` tegi, build kerak emas: PHP, Laravel Blade, Django shablonlari va oddiy HTML uchun. Elementlar: `<imzo-login>`, `<imzo-status>`, `<imzo-key-picker>`, `<imzo-sign-button>`, `<imzo-mobile-qr>`.

::: tip
Bu sahifadagi kod `examples/` papkasidan olinadi va har bir PR da haqiqiy brauzerda tekshiriladi.
:::


## Eng tez yoʻl: `<imzo-login>`

Butun kirish bitta tegda: E-IMZO holati (oʻrnatilmagan boʻlsa yuklab olish havolasi bilan), amaldagi kalitlar, “Kalit bilan kirish” va “E-IMZO ilovasi (ID-karta)” tugmalari, QR kod va tushunarli xatolar.

```html
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="uz"></imzo-login>

<script>
  const login = document.querySelector('imzo-login');
  login.addEventListener('imzo-login', (e) => {
    console.log(e.detail.user);   // { name, pinfl, tin, organization, organizationTin, title }
    location.assign('/cabinet');
  });
</script>
```

Yoʻllarni oʻzgartirish: `login-url`, `mobile-login-url`, `challenge-url` atributlari. Rang va shakl: `--imzo-accent`, `--imzo-radius`, `--imzo-border` CSS oʻzgaruvchilari va `::part(button)`, `::part(select)`. React, Vue, Angular va Svelte da ham oddiy teg sifatida ishlaydi.

Quyidagi kichik elementlar oʻz dizayningizni yigʻish uchun.

## Oʻrnatish

```sh
npm i @imzokit/elements
```

## Sahifa

<<< @/../../../examples/frontend/web-components/index.html{html} [index.html]

## Demo rejimi (E-IMZO siz)

Misolni `?mock` bilan oching: soxta kalit bilan imzolanadi. Backend esa `npx imzokit mock-server` ga ulanadi. Shunday qilib butun oqimni E-IMZO, VPN va API kalitisiz sinab koʻrish mumkin.

## Toʻliq misol

[`examples/frontend/web-components`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/frontend/web-components) · Backend uchun istalgan misolni oling: [Express](/frameworks/node-express), [FastAPI](/frameworks/fastapi), [Laravel](/frameworks/laravel), [Go](/frameworks/go) va boshqalar. Ular bir xil [API kontrakti](/examples/contract)ga amal qiladi.
