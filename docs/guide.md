# Guide: Exponential with Vue 3 (a tour)

**What this is.** A one-page tour of `@exponentialcms/vue`, from set-up to server rendering, with a link to the deep
page of each topic. **When to use it.** To see the whole package at once; follow the links for detail.

Quick example:

```ts
import { createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

app.use(createExponential(createClient({ url: 'https://www.example.com', siteaccess: 'site' })));
```

## Setup

Make one client per site and siteaccess and give it to the app with the plugin. A part of the app that reads another
siteaccess provides its own client in its `setup()`:

```ts
import { provideExponential } from '@exponentialcms/vue';

provideExponential(client.with({ siteaccess: 'eng' }));
```

The browser sees every request: use an anonymous client or the visitor's token there, never an API key. Deep page:
[providing-clients.md](providing-clients.md), [authentication.md](authentication.md).

## Queries

```ts
import { ref } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const id = ref(42);
const { data, error, pending, cacheTags, refresh } = useExponentialQuery<{ node: { name: string } | null }>(
  'query ($id: Int) { node(id: $id) { name } }',
  () => ({ id: id.value }),
);
```

Variables may be an object, a ref, a reactive object or a getter; a change aborts the request before and drops late
answers; `enabled` holds the query back; `refresh()` and `ready()` never reject. Build documents with
`@exponentialcms/query` when the selection comes from configuration:

```ts
import { nodeQuery } from '@exponentialcms/query';
import { useExponentialQuery } from '@exponentialcms/vue';

const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ classes: ['ng_article'], first: 10 }, 'name url');
const news = useExponentialQuery(q.document, q.variables);
```

Deep page: [queries.md](queries.md).

## Rich text

```vue
<ExpRichText :xml="node.body.xml" :resolve-link="resolveLink" :heading-offset="1" tag="div" />
```

Every node is built with `h()`, text stays text, addresses keep a safe scheme. `links` (the field `links` of
`RichText`, the addresses the server resolved for links into the site), `resolveLink`, `link`, `embed` and `custom`
plug in your app. Deep page: [rich-text.md](rich-text.md).

## Images

```vue
<ExpImage :image="node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="(min-width: 60em) 50vw, 100vw" />
```

Ask for the variations in the query. Deep page: [images.md](images.md).

## Server rendering and revalidation

Await the first answer in an async `setup()`:

```ts
import { useExponentialQuery } from '@exponentialcms/vue';

const q = useExponentialQuery('query ($id: Int) { node(id: $id) { name } }', { id: 42 });
await q.ready();
```

`cacheTags` holds the purge tags of the answer; tag the rendered page for a CDN with them and purge by webhook. Never
tag a page rendered with a preview token. With Nuxt, use `@exponentialcms/nuxt`. Deep pages:
[rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [caching.md](caching.md).

## Troubleshooting

The common problems (no client, variables not reactive, double requests with plain SSR) are in
[troubleshooting.md](troubleshooting.md).
