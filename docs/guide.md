# Guide: Exponential with Vue 3

## Setup

Make one client per site and siteaccess, and give it to the app:

```ts
import { createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

const client = createClient({ url: import.meta.env.VITE_EXPONENTIAL_URL, siteaccess: 'site' });
app.use(createExponential(client));
```

A part of the app that reads another siteaccess provides its own client in its `setup()`:

```ts
provideExponential(client.with({ siteaccess: 'eng' }));
```

The browser sees every request, so a browser app uses an anonymous client (the default) or a client that signs in as
the visitor (`bearerToken()` with the visitor's token). Never put an API key into code that reaches the browser.

## Queries

```ts
const id = ref(42);
const { data, error, pending, cacheTags, refresh } = useExponentialQuery<{ node: { name: string } | null }>(
  'query ($id: Int) { node(id: $id) { name } }',
  () => ({ id: id.value }),
);
```

- `variables` may be a plain object, a ref, a reactive object or a getter. The composable reads them as JSON, so a
  change deep inside an object is seen, and the same values are not sent twice.
- Each change aborts the request on its way (its `AbortSignal`) and sends a new one. An answer that arrives after a
  newer request started is dropped: `data` always belongs to the latest variables.
- `data` keeps the last answer while the next one loads; show `pending` as you like.
- `error` holds the error of the latest request (an `ExponentialError` of the client: `kind`, `status`, `requestId`).
- `enabled` (a ref or getter) holds the request back, for example until a route parameter exists. Turning it false
  aborts the request on its way and drops its answer; `refresh()` sends nothing while it is false.
- `refresh()` sends the query again; it returns a promise of the answer.
- Inside a component the request is aborted when the component unmounts. Outside one, run the composable in an
  `effectScope()` and stop the scope when you are done.

Build documents with `@exponentialcms/query` when the selection or the arguments come from configuration:

```ts
import { nodeQuery } from '@exponentialcms/query';
const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ classes: ['ng_article'], first: 10 }, 'name url');
const { data } = useExponentialQuery(q.document, q.variables);
```

## Rich text

```vue
<ExpRichText :xml="node.body.xml" :resolve-link="resolveLink" :heading-offset="1" tag="div" />
```

- `resolveLink(attributes)` turns links into the site (`nodeId`, `objectId`, `urlId`) into addresses. Return
  `undefined` to keep the stored `href`, `null` for text without a link.
- `link(props, children)` renders links with your router: `(p, c) => h(RouterLink, { to: p.href }, () => c)`.
- `embed(attributes, inline)` renders embedded objects (an image of another object, a video); the default is nothing.
- `custom(name, attributes, children, inline)` renders custom tags; the default is `<div data-custom="name">` or a
  `<span>`.
- `richTextNodes(parseRichText(xml), renderers)` gives the same VNodes to a render function of yours.

Every node is built with `h()`; text stays text. Addresses keep a safe scheme only.

## Images

```vue
<ExpImage :image="node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="(min-width: 60em) 50vw, 100vw" />
```

Ask for the variations in the query: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
The component renders nothing when the alias was not asked for or its address is not safe.

## Server rendering and revalidation

With Vue's own SSR, await the first answer in an async `setup()` (inside `<Suspense>` on the client):

```ts
const q = useExponentialQuery(DOCUMENT, { id: 42 });
await q.ready();
```

`cacheTags` holds the purge tags of the answer (`ez-all c87 l89 ...`). A server that caches rendered pages tags them
with these (`cdnCacheTagHeaders(tags, 'cloudflare')` of the client gives the header) and purges by the tags of the
webhook (`createWebhookReceiver()` of the client). Never tag or share a page rendered with a preview token.

With Nuxt, use `@exponentialcms/nuxt`: it brings `useAsyncData`, the Nitro cache and the webhook handler, and reuses
the components of this package.

## Troubleshooting

- "No Exponential client": the app has no `createExponential(client)`, or the composable runs outside a component
  without `options.client`.
- The request runs twice on the server and in the browser: plain Vue SSR does not hand the answer to the browser.
  Serialize it yourself, or use Nuxt.
- A query does not run again when a value changes: give a getter or a ref, not the value itself
  (`() => ({ id: props.id })`, not `{ id: props.id }`).
