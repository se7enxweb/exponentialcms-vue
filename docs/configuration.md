# Configuration reference

**What this is.** Every option and prop of `@exponentialcms/vue`: the plugin, the provider, the query composable and
its options, the result it returns, the rich text component and its renderers, and the image component, each with
type, default and an example. **When to use it.** Whenever you set an option and want to know exactly what it does.

Quick example, a composable with every option:

```ts
import { ref } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const ready = ref(true);
const page = useExponentialQuery<{ node: { name: string } | null }, { alias: string }>(
  'query Page($alias: String) { node(urlAlias: $alias) { name } }',
  () => ({ alias: props.alias }),         // variables: object, ref, reactive or getter
  {
    client,                               // default: the provided client
    enabled: ready,                       // default: true
    requestOptions: { operationName: 'Page', headers: { 'X-Debug': '1' } },
  },
);
```

The client itself (URL, siteaccess, keys, timeouts, retries) is configured in `@exponentialcms/client`: see its
configuration reference.

## createExponential(client)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `client` | `QueryClient` (an `ExponentialClient`, or anything with its `execute()`) | (required) | provided to the whole app under `EXPONENTIAL_CLIENT` |

Returns `{ install(app) }` for `app.use()`. Install it once per app. Installing it a second time makes Vue warn ("App already provides property") and keeps the
last client.

## provideExponential(client)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `client` | `QueryClient` | (required) | provided to the descendants of the component whose `setup()` calls it |

Call it inside `setup()` (Vue's `provide()` rule). The nearest provider wins.

## useExponentialClient()

No parameters. Returns the nearest provided `QueryClient`. Throws `Error('No Exponential client: ...')` when there is
none. Call it inside `setup()` (or inside `app.runWithContext()`).

## useExponentialQuery(document, variables?, options?)

| Parameter | Type | Default | Description |
|---|---|---|---|
| `document` | `TypedDocument<TData, TVariables> \| string` | (required) | the query; fixed for the composable's life |
| `variables` | `MaybeRefOrGetter<TVariables \| undefined>` | `undefined` | a plain object (constant), a ref, a reactive object or a getter; read as JSON, so deep changes are seen and equal values are not sent twice |
| `options` | `ExponentialQueryOptions` | `{}` | below |

### ExponentialQueryOptions

| Option | Type | Default | Description |
|---|---|---|---|
| `client` | `QueryClient` | `useExponentialClient()` | a client for this query only; when given, the composable needs no provider (and can run outside a component) |
| `enabled` | `MaybeRefOrGetter<boolean>` | `true` | while false: nothing is sent, the request on its way is aborted and its answer dropped, `refresh()` resolves at once |
| `devtoolsLabel` | `string` | none | the component the devtools show this query under: added as `meta.component` to each request's `requestOptions.meta`; only client middleware sees it, never the server. Needs a client with `RequestOptions.meta`; an older client ignores it |
| `requestOptions` | `Omit<RequestOptions, 'signal'>` | `{}` | passed to every `client.execute()`: `operationName`, `headers`, `allowPartial`, `method`, `mutation`; the signal is the composable's own |

### ExponentialQuery (the result)

| Member | Type | Description |
|---|---|---|
| `data` | `ShallowRef<TData \| undefined>` | the data of the latest answer; kept while the next one loads; `undefined` before the first |
| `error` | `ShallowRef<unknown>` | the error of the latest request (an `ExponentialError` of the client), cleared when a new request starts |
| `pending` | `Ref<boolean>` | a request is on its way |
| `cacheTags` | `ShallowRef<string[]>` | the cache tags of the latest answer (`[]` before the first) |
| `refresh()` | `() => Promise<void>` | sends the query again with the current variables; nothing while disabled; never rejects (errors go to `error`) |
| `ready()` | `() => Promise<void>` | resolves when the request on its way settles (at once when none); never rejects; for `await` in an async `setup()` |

`data` and `cacheTags` are shallow refs: replace, do not mutate them.

## `<ExpRichText>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `xml` | `string \| null` | `null` | the stored XML of an `ezxmltext` field (`body { xml }`); parsed with `parseRichText()` |
| `document` | `RichTextDocument \| null` | `null` | a tree parsed already; wins over `xml` |
| `tag` | `string \| null` | `null` (a fragment) | wraps the blocks in `div`, `article`, `section`, `main`, `aside` or `span`; any other value is ignored |
| `links` | `readonly RichTextLink[] \| null \| undefined` | none | the field `links` of `RichText` (`body { xml links { urlId nodeId objectId href anchor } }`, Exponential 6.0.15 and later): addresses of links into the site, resolved by the server with the reader's rights; used for a link `resolveLink` leaves `undefined` |
| `resolveLink` | `(attributes: LinkAttributes) => string \| null \| undefined` | none | the address of a link into the site (`nodeId`, `objectId`, `urlId`); `undefined`: `links`, then the stored `href`; `null`: text without a link |
| `link` | `(props: RichTextLinkProps, children: VNodeChild[]) => VNodeChild` | an `<a>` | your link element (RouterLink, NuxtLink); `props.href` is already safe |
| `embed` | `(attributes: EmbedAttributes, inline: boolean) => VNodeChild` | nothing | an embedded object |
| `custom` | `(name, attributes, children, inline) => VNodeChild` | `<div data-custom>` / `<span data-custom>` | a custom tag |
| `headingOffset` | `number` | `0` | added to every heading level; the result stays between 1 and 6 |

In templates write them kebab-case: `:resolve-link`, `:heading-offset`.

## RichTextRenderers (for `richTextNodes()`)

The same five functions and `headingOffset` as the props above, as one object. `richTextNodes(document, renderers = {})`
returns `VNodeChild[]`.

## `<ExpImage>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `image` | `ImageValueLike \| null` | `null` | the `Image` value (`alt`, `variations`) |
| `alias` | `string` | (required) | the alias for `src` |
| `srcSetAliases` | `string[]` | `[]` | aliases for the `srcset`, each with its width |
| `sizes` | `string \| null` | `null` | the `sizes` attribute; written only with a `srcset` |
| `alt` | `string \| null` | `null` | the fallback when the image has no (or an empty) `alt` |
| `loading` | `'lazy' \| 'eager'` | `'lazy'` | use `eager` for the main image at the top of a page |

Always written: `decoding="async"`. Renders nothing (a comment node) when the alias is missing or unsafe.

## EXPONENTIAL_CLIENT

`InjectionKey<QueryClient>`, a `Symbol('exponential-client')`. Provide under it to inject a client without the
plugin; inject it to read the client without the error of `useExponentialClient()`.

## Environment

The package reads no environment variable. Pass your app's configuration to `createClient()`, for example
`import.meta.env.VITE_EXPONENTIAL_URL` with Vite.
