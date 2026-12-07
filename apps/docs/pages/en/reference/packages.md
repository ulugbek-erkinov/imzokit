---
title: "Packages"
description: "All ImzoKit packages: core, desktop, mobile, server, React, Vue, Angular, Svelte, Web Components, React Native, testing, compat and the CLI."
---
| Package | Runs in | What it does |
| --- | --- | --- |
| `@imzokit/core` | Browser | Picks the channel; state, keys, signing, user-facing texts |
| `@imzokit/desktop` | Browser, Electron | Talks to desktop E-IMZO |
| `@imzokit/mobile` | Browser, React Native | ID card: QR, deeplink, polling |
| `@imzokit/server` | Node, Bun, Deno | e-imzo-server client, `imzokit()` and `createImzoApp()` |
| `@imzokit/react · vue · angular · svelte` | Browser | Framework adapters |
| `@imzokit/elements` | Any HTML page | Web Components including `<imzo-login>`; one file for CDNs |
| `@imzokit/react-native` | React Native, Expo | Opens the E-IMZO ID-CARD app |
| `@imzokit/testing` | Vitest, Jest | Fake E-IMZO and e-imzo-server, `demoOptions()` |
| `@imzokit/compat` | Browser | imzo-agnost 1.x API and the official demo's `EIMZOClient` |
| `imzokit` | CLI | doctor, apidoc, server, mock-server, migrate |
| `@imzokit/gost · protocol · transport` | Anywhere | OzDSt 1106, types, WebSocket |