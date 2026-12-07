---
title: "Sandbox: get a test key"
description: "Test your E-IMZO integration in three stages: demo mode with no key, a free test key from test.e-imzo.uz, then production. ID-card emulator, test VPN and a go-live checklist."
---

# Sandbox

You test the integration in three stages. Each is closer to the real thing than the one before; your code stays the same, only the settings change.

| | 1. Demo | 2. Test key | 3. Production |
| --- | --- | --- | --- |
| E-IMZO app | not needed (fake) | needed | needed |
| Key | 3 fake keys | free test key | the user's key |
| e-imzo-server | `npx imzokit mock-server` | with the test VPN | with the production VPN |
| API-KEY | not needed | `localhost` or “Developer mode” | for your domain |
| Legal weight | none | none (test CA) | legally binding |

## 1. Demo: install nothing

Build the UI and the backend logic from day one.

```sh
npx imzokit mock-server     # fake e-imzo-server on 127.0.0.1:8080, accepts every signature
```

```ts
// Development only: a fake E-IMZO with three keys (valid, expired, organisation)
const options = import.meta.env.DEV
  ? await import('@imzokit/testing').then((m) => m.demoOptions())
  : {};
```

The mock-server works with a backend in any language (Python, PHP, Go, Java) and warns when a `/backend/*` call lacks the `Host` or `X-Real-IP` header, the most common production bug.

## 2. Test key: with the real E-IMZO

Now you test with the real E-IMZO app and a real (but test) signature. The key is free and needs no USB token or ID card: you use the **ID-card emulator** built into E-IMZO.

1. Install E-IMZO: [e-imzo.soliq.uz/download](https://e-imzo.soliq.uz/download).
2. E-IMZO tray menu → **Разработка → Эмулятор ID-карты** (Development → ID card emulator).
3. Address: `wss://test.e-imzo.uz/idcard-emulator`, tick **Enable** and confirm. Each time you enable it you get an empty virtual card.
4. Create a test key: [test.e-imzo.uz/registrator/public/ckc.html](https://test.e-imzo.uz/registrator/public/ckc.html).
5. Check the key on the official demo site: [test.e-imzo.uz/demo](https://test.e-imzo.uz/demo/index.php).
6. Check your computer:

```sh
npx imzokit doctor     # E-IMZO version, plugins and the keys it finds
```

A page on `localhost` needs no API-KEY. On a test domain or an IP address, turn on **“Режим разработчика”** (Developer mode) in the E-IMZO tray menu.

The emulator stands in for a real device, so your page sees it like an ID card or USB token: `useKeys()` returns it as a device (`hardware: true`) and `<imzo-login>` lists it. Your site's code does not change.

::: tip Mobile ID-card flow
To test with a phone, install the **E-IMZO ID-CARD** app on Android. Official mobile demo: [test.e-imzo.uz/demo/eimzoidcard](https://test.e-imzo.uz/demo/eimzoidcard/). On your own site the flow needs `mobile.siteId` and a permanent UPLOAD URL on e-imzo-server (stage 3).
:::

### The backend with a test key

To verify a test signature, e-imzo-server connects to the **test VPN** (`testvpn.e-imzo.uz:2443`); test and production VPN keys are issued separately. Without a test VPN key, keep the backend on `mock-server` in stage 2: the frontend signs with the real E-IMZO and the backend accepts the signature.

## 3. Production

For legally binding signatures:

- [ ] **API-KEY** for your domain (E-IMZO v6 loads it itself; for older versions use `connectDesktop({ apiKeys })`).
- [ ] **e-imzo-server**, issued only through the official channel under a contract.
- [ ] **Production VPN key** (`vpn.e-imzo.uz:3443`) and its expiry: `npx imzokit server http://e-imzo-server:8080 --host example.uz`.
- [ ] **SiteID** and a permanent `https://your-domain/frontend/mobile/upload` (for the ID-card flow).
- [ ] The backend sends `Host` (your domain) and `X-Real-IP` (the user's IP); `imzokit()` does this for you.
- [ ] `GET /api/health` is in your monitoring: 503 when e-imzo-server is down, and a `warnings` entry when the VPN key has fewer than 30 days left.

How the three keys differ: [API-KEY, VPN key and SiteID](/en/start/keys). Server setup: [e-imzo-server](/en/guides/e-imzo-server).

## Sources

The test environment addresses come from the official integration guide: [qo0p/e-imzo-doc](https://github.com/qo0p/e-imzo-doc) (section 1.4 “Эмулятор ID-карты”, section 0.3 “API-KEY, VPN-ключ и SiteID”).
