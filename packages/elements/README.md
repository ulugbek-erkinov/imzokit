# @imzokit/elements

E-IMZO Web Components: <imzo-status>, <imzo-key-picker>, <imzo-sign-button>, <imzo-mobile-qr>. One script tag, no build.

```sh
npm i @imzokit/elements
```

## Usage

```html
<script src="https://cdn.jsdelivr.net/npm/@imzokit/elements@0.3/dist/imzokit.iife.js"></script>

<!-- The whole sign-in: E-IMZO status, keys, ID-card QR, readable errors -->
<imzo-login lang="uz"></imzo-login>

<script>
  document.querySelector('imzo-login')
    .addEventListener('imzo-login', (e) => location.assign('/cabinet')); // e.detail.user
</script>

<!-- Or build your own layout from the smaller elements: -->
<imzo-status></imzo-status>
<imzo-key-picker id="keys"></imzo-key-picker>
<imzo-sign-button for="keys" data="Hujjat matni"></imzo-sign-button>
<imzo-mobile-qr></imzo-mobile-qr>
```

## API

| | |
| --- | --- |
| `<imzo-login>` | The whole sign-in: status, keys, key and ID-card buttons, QR, errors; emits `imzo-login` with `{ user }`. Attributes: `login-url`, `mobile-login-url`, `challenge-url`, `lang` |
| `<imzo-status>` | Tells the user what to do: install, allow, update E-IMZO |
| `<imzo-key-picker>` | Lists keys; `.value` is the chosen key |
| `<imzo-sign-button for data>` | Signs; fires `imzo-signed` / `imzo-error` |
| `<imzo-mobile-qr>` | QR code or deeplink; `await el.start()` returns the `documentId` |

## Links

- Documentation: [Oʻzbekcha](https://ulugbek-erkinov.github.io/imzokit/frameworks/web-components) · [English](https://ulugbek-erkinov.github.io/imzokit/en/frameworks/web-components) · [Русский](https://ulugbek-erkinov.github.io/imzokit/ru/frameworks/web-components)
- Examples for React, Vue, Angular, Svelte, Next.js, Nuxt, Express, FastAPI, Laravel, Go, Spring Boot: [examples](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples)
- Source: [packages/elements](https://github.com/ulugbek-erkinov/imzokit/tree/main/packages/elements)

Part of [ImzoKit](https://github.com/ulugbek-erkinov/imzokit), the E-IMZO SDK (E-IMZO, ERI, ЭЦП, elektron raqamli imzo).
ImzoKit is an independent project and is not affiliated with the developer of E-IMZO. License: ISC.
