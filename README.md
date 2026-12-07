# @exponentialcms/vue

[![CI](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

Vue 3 integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a plugin that gives the client
to the app, a query composable that follows reactive variables, aborts the request before and drops stale answers,
and rich text and image components built with render functions. TypeScript, ESM and CommonJS, Node 20+, no runtime
dependencies.

> Status: 1.0.0, not published yet. Peers: `vue` 3.4 or later, `@exponentialcms/client`, `@exponentialcms/richtext`.

## 5-minute Hello World

Exponential 6 with Velocity in a container, a React or Vue app on Vite, a typed query on the page:

```sh
# 1. Exponential 6 (Velocity, SQLite) in Docker, the GraphQL API switched on; prints the .env lines
npx github:se7enxweb/create-exponentialcms server

# 2. The app (--framework react or vue); --sdk-source github until the packages are on npm
npx github:se7enxweb/create-exponentialcms my-site --sdk-source github --framework vue --url http://localhost:8080 --siteaccess site --yes

# 3. Run it, then open http://localhost:5173
cd my-site && npm install && npm run dev
```

The page shows the name of the site's front page and the content below it. The whole walk-through, React and Vue side
by side, with troubleshooting: [create-exponentialcms getting started](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md).

The app's `src/App.vue`, the typed query in about ten lines:

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import { computed } from 'vue';
import { gql } from '@exponentialcms/client';
import { useExponentialQuery } from '@exponentialcms/vue';

type Item = { id: number; name: string };
const Home = gql<{ node: (Item & { children: { nodes: Item[] } }) | null }, { alias: string }>`
  query Home($alias: String) { node(urlAlias: $alias) { id name children { nodes { id name } } } }`;

const { data, pending, error } = useExponentialQuery(Home, { alias: '' });
const page = computed(() => data.value?.node);
const problem = computed(() => (error.value instanceof Error ? error.value.message : 'not found'));
</script>

<template>
  <p v-if="pending && !data">Loading</p>
  <p v-else-if="error || !page">Could not load the page: {{ problem }}</p>
  <main v-else>
    <h1>{{ page.name }}</h1>
    <ul><li v-for="child in page.children.nodes" :key="child.id">{{ child.name }}</li></ul>
  </main>
</template>
```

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

## Features

- **A plugin and providers**: `app.use(createExponential(client))`; `provideExponential()` gives a part of the app
  another siteaccess, site or set of credentials.
- **A query composable** that follows reactive variables (a ref, a reactive object or a getter), aborts the request
  before, drops late answers, never sends equal variables twice, and can wait (`enabled`); `data`, `error`,
  `pending` and `cacheTags` as refs, `refresh()` and `ready()` for server rendering.
- **Rich text as Vue elements**: `ExpRichText` builds VNodes from the parsed tree, never HTML strings; links keep a
  safe scheme; your router links, embeds and custom tags plug in.
- **Responsive images**: `ExpImage` renders one alias with width, height and a srcset; unsafe addresses render nothing.
- **Plain render functions**: no SFC compiler; `@exponentialcms/nuxt` registers the components as they are.
- **Typed** with `gql<Data, Variables>` of the client; ESM and CommonJS; no runtime dependencies.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Vue | 3.4 and later | 3.5 |
| Node.js (SSR, tests) | 20, 22, 24 | yes |
| Browsers, Vite, webpack, Bun, Deno | current versions | no (Vue's public API only) |
| Nuxt | 3 | through `@exponentialcms/nuxt` |
| Peers | `@exponentialcms/client` and `@exponentialcms/richtext` `^1.0.0` | yes |
| Exponential | 6.0 and later, GraphQL API on | contract test and live job |

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md), [Guide](docs/guide.md) | the first hour; the tour |
| [Installation](docs/installation.md), [Configuration](docs/configuration.md) | set-up; every option and prop |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Queries](docs/queries.md), [Rich text](docs/rich-text.md), [Images](docs/images.md), [Providing clients](docs/providing-clients.md) | deep dives |
| [Authentication](docs/authentication.md), [Errors](docs/errors-and-retries.md), [Caching](docs/caching.md), [SSR, SSG, edge](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md) | guides |
| [Testing](docs/testing.md), [Security](docs/security.md), [Performance](docs/performance.md) | quality |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md), [Exponential background](docs/exponential-background.md) | help |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 8 runnable programs |

## Security in short

- Values travel as GraphQL variables, never pasted into the document.
- `ExpRichText` never inserts HTML; links keep a safe scheme only.
- `ExpImage` refuses `javascript:` and `data:` addresses.
- In the browser, use an anonymous client or one that signs in as the visitor: an API key in a bundle is public.

More in [docs/security.md](docs/security.md).

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
