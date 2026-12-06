---
title: "Test yozish"
description: "E-IMZO va e-imzo-server siz test yozish: @imzokit/testing dagi soxta E-IMZO (11 plagin) va soxta e-imzo-server, VPN uzilishini simulyatsiya qilish."
---

<<< @/../snippets/code/testing.ts [login.test.ts]

Haqiqiy E-IMZO va bepul test kaliti bilan qoʻlda sinash: [Sinov maydoni](/guides/sandbox).

## Demo rejimi va mock-server

E-IMZO, VPN va API kalitisiz butun oqimni qoʻlda sinab koʻrish mumkin:

```sh
npx imzokit mock-server        # soxta e-imzo-server: 127.0.0.1:8080, har qanday imzoni qabul qiladi
```

Backend ni `IMZO_SERVER_URL=http://127.0.0.1:8080` bilan ishga tushiring frontendda esa `@imzokit/testing` dagi `demoOptions()` bilan soxta E-IMZO ni yoqing. Bu rejimda soxta kalit bilan imzolanadi, mobil QR oqimi esa bir necha soniyada tugaydi. mock-server istalgan tildagi backend bilan ishlaydi (Python, PHP, Go, Java). Agar `/backend/*` chaqiruvida `Host` yoki `X-Real-IP` sarlavhasi boʻlmasa, u ogohlantirish yozadi.

Misollardagi testlar ham aynan shu yoʻl bilan ishlaydi: [`examples/e2e`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/e2e).
