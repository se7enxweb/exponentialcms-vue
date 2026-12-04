# @exponentialcms/vue

[![CI](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/live.yml)

Vue 3 integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a plugin that gives the client
to the app, a query composable that follows reactive variables, aborts the request before and drops stale answers,
and rich text and image components built with render functions. TypeScript, ESM and CommonJS, Node 20+, no runtime
dependencies.

> Status: 1.0.0, not published yet. Peers: `vue` 3.4 or later, `@exponentialcms/client`, `@exponentialcms/richtext`.

```sh
npm install vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue
```

## Quick start

```ts
// main.ts
import { createApp } from 'vue';
import { createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';
import App from './App.vue';

createApp(App).use(createExponential(createClient({ url: 'https://www.example.com', siteaccess: 'site' }))).mount('#app');
```

```vue
<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useExponentialQuery, ExpRichText, ExpImage } from '@exponentialcms/vue';

const route = useRoute();
const { data, pending, error } = useExponentialQuery<{ node: Page | null }>(
  'query ($alias: String) { node(urlAlias: $alias) { name body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } } }',
  () => ({ alias: String(route.params.path ?? '') }),
);
</script>

<template>
  <p v-if="pending">Loading</p>
  <p v-else-if="error">Could not load the page.</p>
  <article v-else-if="data?.node">
    <h1>{{ data.node.name }}</h1>
    <ExpImage :image="data.node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="100vw" />
    <ExpRichText :xml="data.node.body.xml" :resolve-link="(l) => (l.nodeId ? `/node/${l.nodeId}` : undefined)" />
  </article>
</template>
```

## API

| Export | What it does |
|---|---|
| `createExponential(client)` | a Vue plugin (`app.use`) that provides the client to every component |
| `provideExponential(client)` | provides a client to the components below (another siteaccess, another site) |
| `useExponentialClient()` | the provided client; throws when there is none |
| `EXPONENTIAL_CLIENT` | the injection key, for a test or a framework plugin that provides the client itself |
| `useExponentialQuery(document, variables?, options?)` | `{ data, error, pending, cacheTags, refresh, ready }` refs; runs again when the variables (ref, reactive object or getter) change; options `client`, `enabled`, `requestOptions` |
| `<ExpRichText>` | a rich text as VNodes: props `xml` or `document`, `resolveLink`, `link`, `embed`, `custom`, `headingOffset` (headings stay h1 to h6), `tag` (one of div, article, section, main, aside, span) |
| `richTextNodes(document, renderers)` | the same VNodes for a render function of yours |
| `<ExpImage>` | an `<img>` of one image alias with width, height and a srcset: props `image`, `alias`, `srcSetAliases`, `sizes`, `alt`, `loading` |

## Nuxt

The components and the composable are plain TypeScript with render functions (no SFC compiler), so
`@exponentialcms/nuxt` can register `ExpRichText` and `ExpImage` as they are and only adds what Nuxt has on top:
`useAsyncData` for server rendering without a second request in the browser, and the Nitro cache with its tag index.
In a plain Vue SSR app (no Nuxt), `await useExponentialQuery(...).ready()` in an async `setup()` renders the answer on
the server.

## Security

- Values travel as GraphQL variables, never pasted into the document.
- `ExpRichText` builds elements from the parsed tree: no HTML string is inserted (`v-html` is never needed), and links
  keep a safe scheme only (`http`, `https`, `mailto`, `tel`, a path or an anchor). A `link` renderer of yours receives
  the checked address.
- `ExpImage` uses `imageAttributes()` of the client: a `javascript:` or `data:` address renders nothing.
- In the browser, use an anonymous client or one that signs in as the visitor: an API key in a bundle is public.
- A stale answer never overwrites a newer one, and unmounting a component aborts its request.

More in [docs/guide.md](docs/guide.md).

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
