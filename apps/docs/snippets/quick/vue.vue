<!-- main.ts: app.use(createImzoPlugin()) -->
<script setup lang="ts">
import { describeError, useKeys, useLogin } from '@imzokit/vue';

const { keys } = useKeys(); // desktop E-IMZO keys: { id, label, name, pinfl, expired, … }
const login = useLogin(); // challenge → sign → your backend → { user: Person }
</script>

<template>
  <p v-if="login.result.value">Xush kelibsiz, {{ login.result.value.user.name }}</p>
  <template v-else>
    <button v-for="key in keys" :key="key.id" :disabled="key.expired" @click="login.run(key)">
      {{ key.label }}
    </button>
    <button @click="login.run('mobile')">E-IMZO ilovasi (ID-karta)</button>
    <div v-if="login.prompt.value?.type === 'qr'" v-html="login.prompt.value.svg" />
    <p v-if="login.error.value" role="alert">{{ describeError(login.error.value) }}</p>
  </template>
</template>
