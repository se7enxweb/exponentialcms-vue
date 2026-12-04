# SSR, SSG and the edge

**What this is.** How `@exponentialcms/vue` behaves in a browser SPA, in Vue's own server rendering, in static
generation, and at the edge, and what each needs. **When to use it.** Choosing where your pages render.

Quick example, server rendering a page with an async `setup()`:

```ts
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createExponential, useExponentialQuery } from '@exponentialcms/vue';

const Page = defineComponent({
  async setup() {
    const q = useExponentialQuery<{ node: { name: string } | null }>('{ node(urlAlias: "about") { name } }');
    await q.ready();
    return () => h('h1', q.data.value?.node?.name ?? 'Not found');
  },
});
const html = await renderToString(createSSRApp(Page).use(createExponential(client)));
```

## The four places

| | Browser SPA | Vue SSR | Static generation | Edge |
|---|---|---|---|---|
| queries run | in the browser | on the server, then **again** in the browser on hydration | at build time | in the edge function |
| wait for data | `pending` / `data` refs | `await q.ready()` in async `setup()` | `await q.ready()` | `await q.ready()` |
| credentials | anonymous, visitor token, public read key | anything, kept on the server | a key with read policies | the platform's secrets |
| caching | none by default | a CDN tagged with `cacheTags` | the files | the platform cache |
| recommended with | | Nuxt (`@exponentialcms/nuxt`) | Nuxt `generate`, VitePress (`@exponentialcms/vitepress`) | `@exponentialcms/edge` |

## Browser SPA

The composable runs on mount and on each change of its variables. Show `pending` and `error`; keep the old `data`
visible while the next answer loads, or clear the view yourself. The site needs CORS for your origin.

## Vue's own SSR

- In `setup()`, `useExponentialQuery()` starts its request at once (its watcher is `immediate`, which Vue runs on the
  server too).
- `await q.ready()` in an async `setup()` waits for it; `renderToString` waits for async components. In the browser
  an async `setup()` needs a `<Suspense>` above it.
- **The answer is not transferred to the browser.** Plain Vue SSR has no data hand-over, so hydration runs the query
  again. Either accept the second request, serialize the answers into the page yourself and pass them as initial
  props, or use Nuxt (`useAsyncData` transfers them).
- Make one app per request (`createSSRApp` per request), as Vue SSR requires, and provide a per-request client when
  the request carries a visitor's credentials.
- Errors do not break rendering: `ready()` resolves, `error` is set; pick the HTTP status yourself.

## Static generation

The same async `setup()` works with a static renderer that calls `renderToString` per route. Walk all pages with
`@exponentialcms/query` (`walkChildren`) to get the routes, and rebuild on a webhook. A build runs with a key; give
its owner the read policies of *Anonymous* so the build shows what visitors see.

## The edge

`@exponentialcms/vue` uses only Vue and the client, which runs on Workers, Vercel and Netlify edge functions and Deno
Deploy. `vue/server-renderer`'s `renderToWebStream` streams a page from an edge function. `@exponentialcms/edge`
adds a tag-aware cache there.

## Unmounting and scopes

Inside a component the request is aborted when the component unmounts. Outside a component (a store, a test, a
server utility) run the composable in `effectScope()` and call `scope.stop()`; without a scope the watcher lives as
long as the process.
