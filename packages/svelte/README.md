# @imzokit/svelte

Svelte stores for E-IMZO (Svelte 4/5, SvelteKit): login, signing, keys.

```sh
npm i @imzokit/svelte
```

## Usage

```svelte
<script lang="ts">
  import { describeError, imzoStore, keysStore, loginStore } from '@imzokit/svelte';

  const imzo = imzoStore(); // connects on first use
  const keys = keysStore(imzo.store); // $keys: { id, label, name, pinfl, expired, … }
  const login = loginStore(imzo.store); // $login.result: { user: Person }
  const { prompt } = login; // $prompt: QR code or deeplink
</script>

{#if $login.result}
  <p>Xush kelibsiz, {$login.result.user.name}</p>
{:else}
  {#each $keys as key (key.id)}
    <button disabled={key.expired} onclick={() => login.run(key)}>{key.label}</button>
  {/each}
  <button onclick={() => login.run('mobile')}>E-IMZO ilovasi (ID-karta)</button>
  {#if $prompt?.type === 'qr'}{@html $prompt.svg}{/if}
  {#if $login.error}<p role="alert">{describeError($login.error)}</p>{/if}
{/if}
```

## API

| | |
| --- | --- |
| `imzoStore(options)` | `$imzo` and `.store` |
| `keysStore(store)` | `$keys` and `.refresh()` |
| `loginStore<U>(store, endpoints?)` | `$login` (`pending`, `error`, `result`), `.run()`, `.prompt`, `.event` |
| `signStore(store)` / `mobileSignStore(store)` | The same shape |

## Links

- Documentation: [Oʻzbekcha](https://ulugbek-erkinov.github.io/imzokit/frameworks/svelte) · [English](https://ulugbek-erkinov.github.io/imzokit/en/frameworks/svelte) · [Русский](https://ulugbek-erkinov.github.io/imzokit/ru/frameworks/svelte)
- Examples for React, Vue, Angular, Svelte, Next.js, Nuxt, Express, FastAPI, Laravel, Go, Spring Boot: [examples](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples)
- Source: [packages/svelte](https://github.com/ulugbek-erkinov/imzokit/tree/main/packages/svelte)

Part of [ImzoKit](https://github.com/ulugbek-erkinov/imzokit), the E-IMZO SDK (E-IMZO, ERI, ЭЦП, elektron raqamli imzo).
ImzoKit is an independent project and is not affiliated with the developer of E-IMZO. License: ISC.
