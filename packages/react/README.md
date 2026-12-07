# @imzokit/react

React 19 hooks for E-IMZO: login with a desktop key or the ID card, signing, keys.

```sh
npm i @imzokit/react
```

## Usage

```tsx
import { describeError, ImzoProvider, useKeys, useLogin } from '@imzokit/react';

function Login() {
  const { keys } = useKeys(); // desktop E-IMZO keys: { id, label, name, pinfl, expired, … }
  const login = useLogin(); // challenge → sign → your backend → { user: Person }
  if (login.result) return <p>Xush kelibsiz, {login.result.user.name}</p>;
  return (
    <>
      {keys.map((key) => (
        <button key={key.id} disabled={key.expired} onClick={() => login.run(key)}>
          {key.label}
        </button>
      ))}
      <button onClick={() => login.run('mobile')}>E-IMZO ilovasi (ID-karta)</button>
      {login.prompt?.type === 'qr' && <div dangerouslySetInnerHTML={{ __html: login.prompt.svg }} />}
      {login.error && <p role="alert">{describeError(login.error)}</p>}
    </>
  );
}

export const App = () => (
  <ImzoProvider>
    <Login />
  </ImzoProvider>
);
```

## API

| | |
| --- | --- |
| `<ImzoProvider options store>` | Creates the store, finds E-IMZO on mount, unloads keys on unmount |
| `useImzo()` | `{ status, channel, desktop, version, keys, error }` |
| `useKeys()` | `{ keys, loading, refresh }`; each key is `{ id, label, name, pinfl, tin, organizationTin, validTo, expired, … }`, asked once however many components use it |
| `useLogin(endpoints?)` | `{ run(key | "mobile"), pending, error, result: { user }, prompt, event, reset }` |
| `describeStatus(state, lang?)` · `describeError(error, lang?)` | Sentences for users in Uzbek, Russian or English |
| `useSign()` | `{ run(key, data, options?), pending, error, result, reset }` |
| `useMobileSign()` | `{ run({ auth: true } | { sign: data }), prompt, … }` |

## Links

- Documentation: [Oʻzbekcha](https://ulugbek-erkinov.github.io/imzokit/frameworks/react) · [English](https://ulugbek-erkinov.github.io/imzokit/en/frameworks/react) · [Русский](https://ulugbek-erkinov.github.io/imzokit/ru/frameworks/react)
- Examples for React, Vue, Angular, Svelte, Next.js, Nuxt, Express, FastAPI, Laravel, Go, Spring Boot: [examples](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples)
- Source: [packages/react](https://github.com/ulugbek-erkinov/imzokit/tree/main/packages/react)

Part of [ImzoKit](https://github.com/ulugbek-erkinov/imzokit), the E-IMZO SDK (E-IMZO, ERI, ЭЦП, elektron raqamli imzo).
ImzoKit is an independent project and is not affiliated with the developer of E-IMZO. License: ISC.
