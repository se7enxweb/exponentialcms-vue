# Getting started

**What this is.** A guided first hour with `@exponentialcms/vue`: install, give the client to the app, run a query
in a component, render rich text and images, then server rendering and caching. **When to use it.** You know Vue 3
and want Exponential content in a Vue app. Stop at any step once you have what you need.

Quick example, the whole idea:

```ts
import { createApp, defineComponent, h } from 'vue';
import { createClient } from '@exponentialcms/client';
import { createExponential, useExponentialQuery } from '@exponentialcms/vue';

const Home = defineComponent({
  setup() {
    const { data } = useExponentialQuery<{ node: { name: string } | null }>('{ node(urlAlias: "/") { name } }');
    return () => h('h1', data.value?.node?.name ?? '');
  },
});

createApp(Home).use(createExponential(createClient({ url: 'https://www.example.com', siteaccess: 'site' }))).mount('#app');
```

## Before you start

| You need | Why |
|---|---|
| Vue 3.4 or later | `MaybeRefOrGetter` and `toValue()` |
| `@exponentialcms/client` and `@exponentialcms/richtext` | peer dependencies: the client sends the queries, richtext parses rich text |
| an Exponential 6 site with the GraphQL API on in a siteaccess | the queries go to `/api/graphql` |
| CORS on the site for your app's origin, when the app runs in a browser on another host | see [exponential-background.md](exponential-background.md#cors-for-browsers-on-another-host) |

## Step 1: install

```bash
npm install vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue
```

Other package managers and GitHub installs: [installation.md](installation.md).

## Step 2: give the client to the app

```ts
// main.ts
import { createApp } from 'vue';
import { createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';
import App from './App.vue';

const client = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
createApp(App).use(createExponential(client)).mount('#app');
```

The client is anonymous: it reads what the role *Anonymous* may read. That is right for a browser app. Never put an
API key into code that reaches the browser ([authentication.md](authentication.md)).

## Step 3: a query in a component

```vue
<script setup lang="ts">
import { useExponentialQuery } from '@exponentialcms/vue';

const props = defineProps<{ alias: string }>();
const { data, pending, error } = useExponentialQuery<{ node: { name: string; url: string | null } | null }>(
  'query ($alias: String) { node(urlAlias: $alias) { name url } }',
  () => ({ alias: props.alias }),
);
</script>

<template>
  <p v-if="pending && !data">Loading</p>
  <p v-else-if="error">Could not load the page.</p>
  <h1 v-else-if="data?.node">{{ data.node.name }}</h1>
  <p v-else>Not found</p>
</template>
```

- The variables are a **getter**: when `props.alias` changes, the query runs again, the request before is aborted, and
  a late answer of the old alias is dropped.
- `data` keeps the last answer while the next one loads; `pending` says a request is on its way.
- `error` holds the client's typed error (`kind`, `status`, `requestId`).

More: [queries.md](queries.md).

## Step 4: typed queries

```ts
import { gql } from '@exponentialcms/client';
import { useExponentialQuery } from '@exponentialcms/vue';

interface ArticleData {
  node: { name: string; published: string | null } | null;
}
const Article = gql<ArticleData, { id: number }>`query Article($id: Int!) { node(id: $id) { name published } }`;

const { data } = useExponentialQuery(Article, () => ({ id: props.id })); // data: ShallowRef<ArticleData | undefined>
```

For a whole site, generate the types with `@exponentialcms/codegen`.

## Step 5: rich text and images

```vue
<script setup lang="ts">
import { ExpImage, ExpRichText } from '@exponentialcms/vue';
defineProps<{ node: Page }>();
const resolveLink = (l: { nodeId?: number }) => (l.nodeId ? `/node/${l.nodeId}` : undefined);
</script>

<template>
  <ExpImage :image="node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="100vw" />
  <ExpRichText :xml="node.body.xml" :resolve-link="resolveLink" :heading-offset="1" />
</template>
```

Ask for what they need in the query:
`body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
No `v-html` anywhere: rich text is built as Vue elements. See [rich-text.md](rich-text.md) and [images.md](images.md).

## Step 6: server rendering

With Vue's own SSR, await the answer in an async `setup()`:

```ts
import { defineComponent, h } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

export const PageView = defineComponent({
  props: { alias: { type: String, required: true } },
  async setup(props) {
    const page = useExponentialQuery<{ node: { name: string } | null }>('query ($alias: String) { node(urlAlias: $alias) { name } }', () => ({ alias: props.alias }));
    await page.ready();
    return () => h('h1', page.data.value?.node?.name ?? 'Not found');
  },
});
```

With Nuxt, use `@exponentialcms/nuxt`. Everything about SSR, SSG and the edge: [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).

## Where next

| You want to | Read |
|---|---|
| every prop and option | [configuration.md](configuration.md) |
| another siteaccess in part of the app | [providing-clients.md](providing-clients.md) |
| caching and revalidation | [caching.md](caching.md) |
| tests without a site | [testing.md](testing.md) |
| runnable programs | [examples/](../examples/README.md) |
