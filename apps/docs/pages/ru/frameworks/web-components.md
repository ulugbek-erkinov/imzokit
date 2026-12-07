---
title: "E-IMZO в Web Components (CDN)"
description: "Электронная подпись E-IMZO в Web Components (CDN): вход по ключу или ID-карте (QR), подпись документов и проверка на бэкенде. Полный рабочий пример."
---

# E-IMZO в Web Components (CDN)

Один тег `<script>`, без сборки: для PHP, Laravel Blade, шаблонов Django и обычного HTML. Элементы: `<imzo-login>`, `<imzo-status>`, `<imzo-key-picker>`, `<imzo-sign-button>`, `<imzo-mobile-qr>`.

::: tip
Код на этой странице взят из `examples/` и проверяется в настоящем браузере в каждом pull request.
:::


## Самый быстрый путь: `<imzo-login>`

Весь вход в одном теге: состояние E-IMZO (со ссылкой на скачивание, если он не установлен), действующие ключи, кнопки «Войти с ключом» и «Приложение E-IMZO (ID-карта)», QR-код и понятные ошибки.

```html
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="ru"></imzo-login>

<script>
  const login = document.querySelector('imzo-login');
  login.addEventListener('imzo-login', (e) => {
    console.log(e.detail.user);   // { name, pinfl, tin, organization, organizationTin, title }
    location.assign('/cabinet');
  });
</script>
```

Маршруты меняются атрибутами `login-url`, `mobile-login-url` и `challenge-url`. Оформление — CSS-переменные `--imzo-accent`, `--imzo-radius`, `--imzo-border` и `::part(button)`, `::part(select)`. Работает и как обычный тег в React, Vue, Angular и Svelte.

Элементы ниже — чтобы собрать свой вариант.

## Установка

```sh
npm i @imzokit/elements
```

## Страница

<<< @/../../../examples/frontend/web-components/index.html{html} [index.html]

## Демо-режим (без E-IMZO)

Откройте пример с `?mock` — подпись будет сделана фиктивным ключом, а бэкенд подключите к `npx imzokit mock-server`. Так можно пройти весь сценарий без E-IMZO, VPN и API-ключа.

## Полный пример

[`examples/frontend/web-components`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/frontend/web-components) · Подойдёт любой бэкенд: [Express](/en/frameworks/node-express), [FastAPI](/en/frameworks/fastapi), [Laravel](/en/frameworks/laravel), [Go](/en/frameworks/go) и другие — все следуют одному [API-контракту](/en/examples/contract).
