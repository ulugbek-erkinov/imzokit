---
title: "Тестирование"
description: "Тесты без E-IMZO и e-imzo-server: поддельный E-IMZO (11 плагинов) и поддельный e-imzo-server из @imzokit/testing, включая имитацию сбоя VPN."
---

<<< @/../snippets/code/testing.ts [login.test.ts]

Для ручной проверки с настоящим E-IMZO и бесплатным тестовым ключом смотрите [Песочницу](/ru/guides/sandbox).

## Демо-режим и mock-server

Весь сценарий можно прокликать без E-IMZO, VPN и API-KEY:

```sh
npx imzokit mock-server        # поддельный e-imzo-server на 127.0.0.1:8080, принимает любую подпись
```

Запустите бэкенд с `IMZO_SERVER_URL=http://127.0.0.1:8080`, а на фронтенде включите поддельный E-IMZO через `demoOptions()` из `@imzokit/testing`: подпись идёт поддельным ключом, а сценарий с ID-картой завершается за несколько секунд. Mock-server работает с бэкендами на любом языке (Python, PHP, Go, Java) и предупреждает, если в запросе `/backend/*` нет `Host` или `X-Real-IP`.

Тесты примеров используют ровно это: [`examples/e2e`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/e2e).
