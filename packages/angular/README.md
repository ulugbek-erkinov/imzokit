# @imzokit/angular

Angular signals for E-IMZO: standalone, zoneless, no decorators needed.

```sh
npm i @imzokit/angular
```

## Usage

```ts
// main.ts: bootstrapApplication(App, { providers: [provideImzo()] })
import { Component } from '@angular/core';
import { describeError, injectKeys, injectLogin } from '@imzokit/angular';

@Component({
  selector: 'app-login',
  template: `
    @if (login.result(); as reply) {
      <p>Xush kelibsiz, {{ reply.user.name }}</p>
    } @else {
      @for (key of keys.keys(); track key.id) {
        <button [disabled]="key.expired" (click)="login.run(key)">{{ key.label }}</button>
      }
      <button (click)="login.run('mobile')">E-IMZO ilovasi (ID-karta)</button>
      @if (login.error(); as error) {
        <p role="alert">{{ describeError(error) }}</p>
      }
    }
  `,
})
export class Login {
  protected readonly keys = injectKeys(); // signals
  protected readonly login = injectLogin(); // result: { user: Person }
  protected readonly describeError = describeError;
}
```

## API

| | |
| --- | --- |
| `provideImzo(options)` | For `bootstrapApplication` providers |
| `injectImzo()` | `{ state: Signal<ImzoSnapshot>, store }` |
| `injectKeys()` | `{ keys(), loading(), refresh() }` |
| `injectLogin<U>(endpoints?)` | `{ run, pending(), error(), result(), prompt(), event(), reset }` |
| `injectSign()` / `injectMobileSign()` | The same shape |

## Links

- Documentation: [Oʻzbekcha](https://ulugbek-erkinov.github.io/imzokit/frameworks/angular) · [English](https://ulugbek-erkinov.github.io/imzokit/en/frameworks/angular) · [Русский](https://ulugbek-erkinov.github.io/imzokit/ru/frameworks/angular)
- Examples for React, Vue, Angular, Svelte, Next.js, Nuxt, Express, FastAPI, Laravel, Go, Spring Boot: [examples](https://github.com/ulugbek-erkinov/imzokit/tree/main/examples)
- Source: [packages/angular](https://github.com/ulugbek-erkinov/imzokit/tree/main/packages/angular)

Part of [ImzoKit](https://github.com/ulugbek-erkinov/imzokit), the E-IMZO SDK (E-IMZO, ERI, ЭЦП, elektron raqamli imzo).
ImzoKit is an independent project and is not affiliated with the developer of E-IMZO. License: ISC.
