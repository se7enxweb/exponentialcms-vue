# Providing clients (deep dive)

**What this is.** How the client reaches components: the plugin, per-subtree providers, the injection key, and the
explicit `client` option, with the rules Vue's provide and inject impose. **When to use it.** More than one site,
siteaccess or set of credentials in one app; tests; framework plugins.

Quick example:

```ts
import { createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

app.use(createExponential(createClient({ url: 'https://www.example.com', siteaccess: 'site' })));
```

## Four ways, nearest wins

| Way | Scope | Use |
|---|---|---|
| `app.use(createExponential(client))` | the whole app | the default client |
| `provideExponential(client)` in a component's `setup()` | that component's descendants | another siteaccess, a visitor's token, a second site |
| `app.provide(EXPONENTIAL_CLIENT, client)` | the whole app | tests, framework plugins (the same as the plugin) |
| `useExponentialQuery(doc, vars, { client })` | that query | a one-off, or code outside components |

`useExponentialClient()` returns the nearest provided one and throws when there is none.

## Rules from Vue

- `provideExponential()` and `useExponentialClient()` must run inside `setup()` (before any `await` in an async
  setup), or inside `app.runWithContext()`.
- A component does not see what it provides itself, only its descendants do.
- A provided value is not reactive: to switch the client, re-create the subtree (give it a `key`).

## Recipes

A second site in a sidebar:

```ts
import { defineComponent, h } from 'vue';
import { createClient } from '@exponentialcms/client';
import { provideExponential } from '@exponentialcms/vue';

const partnerSite = createClient({ url: 'https://partner.example.org', siteaccess: 'site' });
export const PartnerNews = defineComponent({
  setup(_props, { slots }) {
    provideExponential(partnerSite);
    return () => h('aside', slots['default']?.());
  },
});
```

A client for any code with the app's context (a router guard):

```ts
import { useExponentialClient } from '@exponentialcms/vue';

const siteName = await app.runWithContext(async () => {
  const c = useExponentialClient();
  return (await c.execute<{ siteaccess: { name: string } }>('{ siteaccess { name } }')).data.siteaccess.name;
});
```

## QueryClient

The composables need only `execute()`. Anything with that method works: an `ExponentialClient`, a wrapper that adds
logging or a cache, or a fake in tests.
