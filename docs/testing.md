# Testing with the mock

**What this is.** How to test Vue components and composables that use `@exponentialcms/vue` without a site: a fake
client, the mock site of the examples, server rendering in tests, and effect scopes. **When to use it.** Unit tests
and CI.

Quick example, a component rendered against a fake client:

```ts
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { EXPONENTIAL_CLIENT, useExponentialQuery, type QueryClient } from '@exponentialcms/vue';

const fake = { execute: async () => ({ data: { node: { name: 'About us' } }, cacheTags: [] }) } as unknown as QueryClient;
const Title = defineComponent({
  async setup() {
    const q = useExponentialQuery<{ node: { name: string } }>('{ node(id: 60) { name } }');
    await q.ready();
    return () => h('h1', q.data.value?.node.name);
  },
});
const app = createSSRApp(Title);
app.provide(EXPONENTIAL_CLIENT, fake);
console.log(await renderToString(app)); // <h1>About us</h1>
```

## Three levels of fake

| Level | What | When |
|---|---|---|
| a `QueryClient` object | `{ execute: async () => ({ data, cacheTags }) }` | a component's rendering only |
| a real client with a mock `fetch` | `createClient({ url, fetch: mockSite(...).fetch })` (examples/_mock/site.ts) | headers, variables, errors exactly as the client produces them |
| a contract test | the package's `npm run test:contract` against a test site | queries against a real schema |

The examples use the second: copy [`examples/_mock/site.ts`](../examples/_mock/site.ts) into your tests.

## Testing the composable without a component

Run it in an `effectScope()`, change the variables, wait a tick, then `ready()`:

```ts
import { effectScope, nextTick, ref } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const id = ref(1);
const scope = effectScope();
const q = scope.run(() => useExponentialQuery('query ($id: Int) { node(id: $id) { name } }', () => ({ id: id.value }), { client }));
id.value = 2;
await nextTick();   // the watcher runs before the next render
await q?.ready();   // the request of id 2 settled
scope.stop();       // aborts anything on its way
```

Pass `options.client` so no provider is needed.

## Simulating order and failures

To test that late answers are dropped, use a fake whose answers you release by hand (the package's own tests do this:
`test/vue.test.ts`, `manualClient()`), or a mock handler that resolves after a delay (example 02). For errors return
`{ errors: [...] }` or `{ fail: new TypeError('fetch failed') }` from a mock handler (example 03). Pass
`retry: false` to the client in tests so failures are immediate.

## Testing in a DOM

The examples render with `vue/server-renderer`, which needs no DOM. With `@vue/test-utils` and happy-dom or jsdom,
`mount()` works the same way: provide the client with `global: { provide: { [EXPONENTIAL_CLIENT as symbol]: fake } }`
or `global: { plugins: [createExponential(fake)] }`, and `await flushPromises()` before asserting.

## What a mock cannot tell you

Whether your query text fits the site's schema, whether the site's policies allow it, and whether CORS lets the
browser read the headers. Keep one contract test against a test site (never production).
