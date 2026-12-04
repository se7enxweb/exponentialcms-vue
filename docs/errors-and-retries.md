# Errors and retries

**What this is.** How failures reach a Vue component through `useExponentialQuery()`, what the `error` ref holds,
what is retried and by whom, and how aborted requests behave. **When to use it.** Writing the error states of your
components.

Quick example:

```vue
<script setup lang="ts">
import { computed } from 'vue';
import { ExponentialError, ExponentialGraphQLError } from '@exponentialcms/client';
import { useExponentialQuery } from '@exponentialcms/vue';

const { data, error, refresh } = useExponentialQuery<{ node: { name: string } | null }>('{ node(urlAlias: "about") { name } }');
const message = computed(() => {
  const e = error.value;
  if (!e) return '';
  if (e instanceof ExponentialGraphQLError && e.hasCode('FORBIDDEN')) return 'Please sign in.';
  if (e instanceof ExponentialError && (e.kind === 'network' || e.kind === 'timeout')) return 'The site is not reachable.';
  return 'Something went wrong.';
});
</script>

<template>
  <p v-if="message">{{ message }} <button @click="refresh()">Try again</button></p>
  <h1 v-else-if="data?.node">{{ data.node.name }}</h1>
</template>
```

## What the composable does with errors

| Situation | `error` | `data` | `pending` |
|---|---|---|---|
| a request fails | the error (an `ExponentialError` of the client, or whatever the client threw) | kept as it was (the last good answer) | `false` |
| a new request starts | cleared to `undefined` | kept | `true` |
| a request is aborted because the variables changed, `enabled` turned false or the component unmounted | not set: the abort is never reported | kept | follows the newer request |
| an answer arrives after a newer request started | not set | not set: the late answer is dropped | follows the newer request |

The composable never throws and its promises (`refresh()`, `ready()`) never reject: every failure lands in `error`.

## The errors you will see

They come from `@exponentialcms/client`. Decide by `instanceof`, `kind` and `codes`, never by `message` (it is
translated and may change).

| Class | `kind` | Typical cause | Suggested UI |
|---|---|---|---|
| `ExponentialGraphQLError` | `graphql` | a server code: `FORBIDDEN`, `BAD_USER_INPUT`, `VALIDATION` ... | `FORBIDDEN`: sign-in prompt; `VALIDATION`: a deploy problem, show a generic error |
| `ExponentialRateLimitError` | `rate-limited` | too many requests (`retryAfterMs`) | "Try again in a moment" |
| `ExponentialShieldChallengeError` | `shield-challenge` | the site's request shield wants a browser check | tell the site's administrators |
| `ExponentialHttpError` | `http` | a proxy error page, 5xx | "Try again" |
| `ExponentialNetworkError`, `ExponentialTimeoutError` | `network`, `timeout` | offline, DNS, slow site | offline notice with a retry button |
| `ExponentialInvalidResponseError` | `invalid-response` | the URL does not reach `/api/graphql` | a configuration problem |
| `Error('No Exponential client ...')` | | thrown synchronously by `useExponentialClient()` when no client is provided | fix the app set-up |

`ExponentialAbortError` never reaches `error`: the composable aborts only requests whose answers it no longer wants.

## Content that is not there is not an error

A query for content that does not exist, or that the user may not read, answers `node: null`, not an error. Show your
404 for `data.value?.node === null`.

## Partial answers

By default a GraphQL error in any field throws in the client. To keep the fields that worked, pass
`requestOptions: { allowPartial: true }`: `data` then holds the partial data. The errors of a partial answer are not
exposed by the composable; call `client.execute()` yourself when you need them.

## Retries

The **client** retries queries on network errors, timeouts, 502/503/504 and short rate limits, with backoff
(`retry` option of `createClient`). The composable adds no retries of its own: `refresh()` is your manual retry. A
mutation sent through the composable (`requestOptions: { mutation: true }` or a mutation document) is not retried by
the client; prefer `@exponentialcms/write` for mutations.

## Errors during server rendering

With an async `setup()` and `await q.ready()`, a failed query does not make `renderToString` fail: `ready()` resolves,
`error` is set, and the component renders its error state. Decide the HTTP status of the page yourself (for example
503 on `network` or `timeout`, 404 on `node === null`).
