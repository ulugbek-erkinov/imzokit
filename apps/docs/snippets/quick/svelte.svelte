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
