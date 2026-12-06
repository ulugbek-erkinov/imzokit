---
title: "E-IMZO with Web Components (CDN)"
description: "E-IMZO digital signatures in Web Components (CDN): login with a key or the ID card (QR), signing documents and verifying them on the backend. A complete working example."
---

# E-IMZO with Web Components (CDN)

One `<script>` tag, no build step: for PHP, Laravel Blade, Django templates and plain HTML. Elements: `<imzo-login>`, `<imzo-status>`, `<imzo-key-picker>`, `<imzo-sign-button>`, `<imzo-mobile-qr>`.

::: tip
The code on this page comes from `examples/` and is clicked through in a real browser on every pull request.
:::


## Fastest: `<imzo-login>`

The whole sign-in in one tag: the E-IMZO state (with a download link when it is missing), the valid keys, “Sign in with a key” and “E-IMZO app (ID card)” buttons, the QR code and readable errors.

```html
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<imzo-login lang="en"></imzo-login>

<script>
  const login = document.querySelector('imzo-login');
  login.addEventListener('imzo-login', (e) => {
    console.log(e.detail.user);   // { name, pinfl, tin, organization, organizationTin, title }
    location.assign('/cabinet');
  });
</script>
```

Change the routes with the `login-url`, `mobile-login-url` and `challenge-url` attributes. Style it with the `--imzo-accent`, `--imzo-radius` and `--imzo-border` CSS variables and `::part(button)`, `::part(select)`. It also works as a plain tag in React, Vue, Angular and Svelte.

The smaller elements below are for building your own layout.

## Install

```sh
npm i @imzokit/elements
```

## Page

<<< @/../../../examples/frontend/web-components/index.html{html} [index.html]

## Demo mode (no E-IMZO)

Open the example with `?mock` to sign with a fake key, and point the backend at `npx imzokit mock-server`. You can click through every flow with no E-IMZO, VPN or API key.

## Full example

[`examples/frontend/web-components`](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples/frontend/web-components) · Pair it with any backend: [Express](/en/frameworks/node-express), [FastAPI](/en/frameworks/fastapi), [Laravel](/en/frameworks/laravel), [Go](/en/frameworks/go) and more. They all follow the same [API contract](/en/examples/contract).
