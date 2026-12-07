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
