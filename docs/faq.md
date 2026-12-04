# FAQ

**What this is.** Short answers about `@exponentialcms/vue`. **When to use it.** Before opening an issue.

Quick example: *Can I use the components without the composable?* Yes:

```ts
import { h } from 'vue';
import { ExpImage } from '@exponentialcms/vue';

const vnode = h(ExpImage, { image: null, alias: 'i480' }); // renders nothing for a missing image
```

**Does it work with the Options API?**
The components do. The composable needs `setup()` (Options API components can have a `setup()` too).

**Does it cache?**
No. See [caching.md](caching.md) and Nuxt.

**Why `ShallowRef` for `data`?**
A large answer made deeply reactive costs memory and time; answers are replaced, not mutated.

**Can I change the query document at run time?**
No: the document is fixed per composable. Vary the variables, or create the component again with another document.

**Can I use `v-html` with the `html` field instead of `ExpRichText`?**
You can, if you trust every editor fully. `ExpRichText` is safer and lets you plug in your router links and embeds.

**How do I use RouterLink for rich text links?**
`:link="(p, children) => h(RouterLink, { to: p.href }, () => children)"`.

**Does it support mutations?**
`useExponentialQuery` is for queries. Send mutations with the client or `@exponentialcms/write` in an event handler.

**Does it support subscriptions?**
Not as a composable. Call `client.subscribe()` in `onMounted` and stop it with an `AbortController` in
`onUnmounted`.

**Pinia?**
Call `useExponentialQuery` in a setup store with `options.client`, or call the client directly in actions.

**Vue 2?**
No: Vue 3.4 or later.

**Nuxt?**
Use `@exponentialcms/nuxt`; it reuses this package's components.

**Which Exponential versions?**
6.0 and later with the GraphQL API on.
