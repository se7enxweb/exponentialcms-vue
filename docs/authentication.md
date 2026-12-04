# Authentication

**What this is.** Which credentials a Vue app should send to Exponential, where they come from, and how to give
different parts of the app different credentials. **When to use it.** Before reading anything the role *Anonymous*
may not read, and before shipping a browser build.

Quick example:

```ts
import { bearerToken, createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

declare const visitor: { token(): string; refresh(): Promise<boolean> };
app.use(createExponential(createClient({
  url: 'https://www.example.com',
  auth: bearerToken(() => visitor.token(), () => visitor.refresh()),
})));
```

## This package signs in nobody

`@exponentialcms/vue` sends every query through the client you provide. Credentials are the client's business:
`anonymous()` (the default), `apiKey()`, `bearerToken()` or your own strategy. Everything about them is in the
authentication guide of `@exponentialcms/client`; this page covers what changes in a Vue app.

## Where the code runs decides the credentials

| Where | Use |
|---|---|
| a browser SPA | anonymous, a visitor's OAuth token (`bearerToken`), or a **public read key** |
| server rendering (Vue SSR, Nuxt) of public pages | anonymous, or a key held only on the server |
| server rendering for signed-in visitors | the visitor's token, in a client made per request |

**Never** put a personal API key (`expk_...`) in code that reaches the browser: environment variables prefixed
`VITE_` or `NUXT_PUBLIC_` end up in the bundle. Anybody can read them.

## Different credentials in different parts of the app

```ts
import { defineComponent, h } from 'vue';
import { bearerToken } from '@exponentialcms/client';
import { provideExponential } from '@exponentialcms/vue';

declare const visitorToken: () => string;
// public pages use the app's anonymous client; the account area signs in as the visitor
export const AccountArea = defineComponent({
  setup(_props, { slots }) {
    provideExponential(client.with({ auth: bearerToken(visitorToken) }));
    return () => h('div', slots['default']?.());
  },
});
```

## Server rendering per visitor

On the server, a module-level client is shared by every request. A visitor's token must never go into it. Make a
client per request and give it to that request's app:

```ts
import { createSSRApp, h } from 'vue';
import { bearerToken } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

export function appFor(token: string | undefined) {
  const perRequest = token ? client.with({ auth: bearerToken(token) }) : client;
  return createSSRApp({ render: () => h('main') }).use(createExponential(perRequest));
}
```

A page rendered for a signed-in visitor is private: never cache or tag it for a CDN ([caching.md](caching.md)).

## Expired tokens

`bearerToken(token, refresh)` calls `refresh` once after a 401 and repeats the request. If it fails, the composable's
`error` ref holds the error (`status` 401): send the visitor to sign in again.

```ts
import { watch } from 'vue';
import { ExponentialError } from '@exponentialcms/client';
import { useExponentialQuery } from '@exponentialcms/vue';

declare function goToSignIn(): void;
const { error } = useExponentialQuery('{ currentUser { name } }');
watch(error, (e) => {
  if (e instanceof ExponentialError && e.status === 401) goToSignIn();
});
```

## Checking who a query runs as

```ts
import { useExponentialQuery } from '@exponentialcms/vue';

const who = useExponentialQuery<{ currentUser: { name: string; signedInBy: string } }>('{ currentUser { name signedInBy } }');
// who.data.value?.currentUser.signedInBy: 'anonymous', 'apikey' or 'token'
```
