---
title: "Вход через E-IMZO (десктоп)"
description: "Вход пользователя по электронной подписи: получить challenge, подписать его в E-IMZO, проверить через /backend/auth. Работает с PFX, ID-картой, BAIK и CKC."
---

Схема: сервер выдаёт challenge → пользователь подписывает его в E-IMZO → ваш бэкенд проверяет подпись через `/backend/auth` и открывает сессию.

<<< @/../snippets/code/desktopLoginFront.ts [Браузер]
<<< @/../snippets/code/quickstartServer.ts [Бэкенд]

::: warning
Никогда не кешируйте ответ `/frontend/challenge`. Прокси ImzoKit ставит `Cache-Control: no-store`.
:::

Когда блок `await using` заканчивается, ключ выгружается из E-IMZO (`unload_key`). Чтобы подписывать несколько раз на одной странице, используйте `client.ring.get(key)`: тогда E-IMZO запоминает пароль (на 6 часов, если пользователь отметил флажок, иначе на 1 минуту). Через 23 часа ImzoKit сам загружает ключ заново: E-IMZO хранит идентификатор ключа 24 часа.

Проще всего — `useLogin()` в React, Vue, Angular и Svelte или тег `<imzo-login>`: они делают всё это за вас ([Быстрый старт](/ru/start/quickstart)).
