# @exponentialcms/vue

[![CI](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-vue/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

Vue 3 integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a plugin that gives the client
to the app, a query composable that follows reactive variables, aborts the request before and drops stale answers,
and rich text and image components built with render functions. TypeScript, ESM and CommonJS, Node 20+, no runtime
dependencies.

## Install

> Not on npm yet: the first release is being prepared. Until then install it from GitHub:
> `npm i github:se7enxweb/exponentialcms-vue` (and the same for `exponentialcms-client` and `exponentialcms-richtext`).

```sh
npm i @exponentialcms/vue @exponentialcms/client @exponentialcms/richtext vue
```

| Peer dependency | Version |
|---|---|
| `vue` | `^3.4.0` (tested with 3.5) |
| `@exponentialcms/client` | `^1.0.0` |
| `@exponentialcms/richtext` | `^1.0.0` (parses the rich text `ExpRichText` renders) |

The package has no runtime dependencies of its own. Exponential 6.0.15 or later (main) with the GraphQL API switched
on serves the queries; the `links` of a rich text field need that version too.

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

### A new app in five minutes

Exponential 6 with Velocity in a container, a React or Vue app on Vite, a typed query on the page:

```sh
# 1. Exponential 6 (Velocity, SQLite) in Docker, the GraphQL API switched on; prints the .env lines
npx github:se7enxweb/create-exponentialcms server

# 2. The app (--framework react or vue); --sdk-source github installs the packages from GitHub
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

### Features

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

## API reference

Every export with its signature and an example: [docs/api-reference.md](docs/api-reference.md), generated from the
TSDoc of the source (`npm run docs:api`). The main exports:

| Export | What it is |
|---|---|
| `createExponential(client)` | the plugin: `app.use(createExponential(client))` provides the client to the whole app |
| `provideExponential(client)`, `useExponentialClient()`, `EXPONENTIAL_CLIENT` | give a part of the app another client; read the nearest one |
| `useExponentialQuery(document, variables?, options?)` | the query composable: `data`, `error`, `pending`, `cacheTags`, `refresh()`, `ready()` |
| `ExpRichText`, `richTextNodes()` | a rich text field as VNodes (the RichText component of this package) |
| `ExpImage` | an `<img>` of an image alias with width, height, srcset, sizes and `loading="lazy"` |
| types | `QueryClient`, `ExponentialQuery`, `ExponentialQueryOptions`, `RichTextRenderers`, `RichTextLinkProps` |

## Configuration

Every option and prop with type, default and an example: [docs/configuration.md](docs/configuration.md). The client
itself (URL, siteaccess, keys, timeouts, retries) is configured in `@exponentialcms/client`.

`useExponentialQuery` options:

| Option | Type | Default | Description |
|---|---|---|---|
| `client` | `QueryClient` | the provided client | the client of this query |
| `enabled` | `MaybeRefOrGetter<boolean>` | `true` | holds the request back while false; turning false aborts the request on its way |
| `requestOptions` | `RequestOptions` of the client | none | operation name, headers, `meta` and the rest, passed to `execute()` |
| `devtoolsLabel` | `string` | none | sent as `meta.component` of each request for `@exponentialcms/devtools`; never sent to the server |

`ExpRichText` props:

| Prop | Type | Default | Description |
|---|---|---|---|
| `xml` | `string \| null` | `null` | the stored XML of the field (`body { xml }`) |
| `document` | `RichTextDocument \| null` | `null` | a tree of `parseRichText()`; wins over `xml` |
| `links` | `RichTextLink[]` | none | the field's `links` from GraphQL: the addresses the server resolved |
| `resolveLink` | `(link) => string \| null \| undefined` | none | your address of a link into the site; `undefined` falls back to `links`, then `href` |
| `link` | `(props, children) => VNodeChild` | `<a>` | your link element (a router link) |
| `embed` | `(attributes, inline) => VNodeChild` | nothing | an embedded object |
| `custom` | `(name, attributes, children, inline) => VNodeChild` | `<div data-custom>` / `<span data-custom>` | a custom tag |
| `headingOffset` | `number` | `0` | added to every heading level, kept within h1 to h6 |
| `tag` | `'div' \| 'article' \| 'section' \| 'main' \| 'aside' \| 'span' \| null` | `null` (a fragment) | a wrapping element |

`ExpImage` props:

| Prop | Type | Default | Description |
|---|---|---|---|
| `image` | `ImageValueLike \| null` | `null` | the image field (`image { alt variations(aliases: [...]) { alias url width height } }`) |
| `alias` | `string` | (required) | the alias for `src` |
| `srcSetAliases` | `string[]` | `[]` | aliases for `srcset`, by width |
| `sizes` | `string \| null` | `null` | `sizes`, used only with a srcset |
| `alt` | `string \| null` | `null` | alternative text when the image has none (else `''`) |
| `loading` | `'lazy' \| 'eager'` | `'lazy'` | `decoding="async"` is always set |

## Errors

The composable never throws and its promises (`refresh()`, `ready()`) never reject: every failure lands in the
`error` ref. The components throw nothing; unsafe or missing values render nothing. More in
[docs/errors-and-retries.md](docs/errors-and-retries.md).

| Error | When |
|---|---|
| `Error('No Exponential client: ...')` | thrown by `useExponentialClient()` (and so by a query without a `client` option) when no client was provided |
| `ExponentialGraphQLError` (client) | in `error`: the server answered with GraphQL errors (`FORBIDDEN`, `BAD_USER_INPUT`, ...) |
| `ExponentialHttpError`, `ExponentialRateLimitError`, `ExponentialShieldChallengeError` (client) | in `error`: an HTTP error, too many requests, a request shield check |
| `ExponentialNetworkError`, `ExponentialTimeoutError`, `ExponentialInvalidResponseError` (client) | in `error`: offline or slow site, a URL that does not reach the API |

`ExponentialAbortError` never reaches `error`: the composable aborts only requests whose answers it no longer wants.

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 (SSR, tests) | yes | yes (every push, with Vue 3.5) |
| Vue | 3.4 and later | 3.5 (`vue/server-renderer` renders the components in the tests) |
| Browsers, Vite, webpack | current versions | not tested in CI (Vue's public API only, no Node API) |
| Bun, Deno | current versions | not tested in CI (no Node-only API is used) |
| Nuxt 3 | through `@exponentialcms/nuxt` | through that package's tests |
| Exponential | 6.0.15 or later (main), GraphQL API on | contract tests; the daily live job |

## Security

- Values travel as GraphQL variables, never pasted into the document.
- `ExpRichText` never inserts HTML; links keep a safe scheme only.
- `ExpImage` refuses `javascript:` and `data:` addresses.
- In the browser, use an anonymous client or one that signs in as the visitor: an API key in a bundle is public.
  Keep API keys and preview tokens on the server (SSR, server routes) and out of the client-side bundle.

More in [docs/security.md](docs/security.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client this package provides
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text parser `ExpRichText` renders
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): a typed query builder for `useExponentialQuery`
- [@exponentialcms/nuxt](https://github.com/se7enxweb/exponentialcms-nuxt): Nuxt on top of this package
- [@exponentialcms/react](https://github.com/se7enxweb/exponentialcms-react): the same components for React (`RichText`, `ExpImage`)
- [create-exponentialcms](https://github.com/se7enxweb/create-exponentialcms): a new Vue app wired to a site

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

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
