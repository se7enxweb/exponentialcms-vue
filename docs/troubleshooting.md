# Troubleshooting

**What this is.** Symptoms, causes and fixes for `@exponentialcms/vue`. **When to use it.** Something does not render
or does not update.

Quick example, the first check: does the composable see a client and an answer at all?

```ts
import { watch } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const probe = useExponentialQuery('{ siteaccess { name } currentUser { signedInBy } }');
watch([probe.data, probe.error], ([data, error]) => console.log({ data, error }));
```

## Set-up

| Symptom | Cause | Fix |
|---|---|---|
| `Error: No Exponential client: install createExponential(client) ...` | no plugin and no provider above the component, or the composable runs outside `setup()` | `app.use(createExponential(client))`, or pass `options.client` |
| `inject() can only be used inside setup()` warning | the composable was called after an `await` in `setup()`, or in an event handler | call it before any `await`, at the top of `setup()` |
| the second `app.use(createExponential(...))` warns "App already provides property" | the plugin installed twice | install once; use `provideExponential()` for parts of the app |

## Reactivity

| Symptom | Cause | Fix |
|---|---|---|
| the query does not run again when a prop changes | the variables were passed as a plain object (`{ id: props.id }`), which is read once | pass a getter: `() => ({ id: props.id })` |
| the query runs only once with `enabled` | `enabled` was a plain boolean | pass a ref or a getter |
| `data` shows the old page for a moment | by design: `data` is kept while the next answer loads | show `pending`, or clear your view on change |
| two components send the same request | the composable has no shared cache | lift the query to a parent, or use Nuxt / a store |
| changing a value inside `data` does not re-render | `data` is a shallow ref | replace `data.value`, or copy into your own `ref` |

## Server rendering

| Symptom | Cause | Fix |
|---|---|---|
| the server renders the loading state | `setup()` did not await | `await q.ready()` in an async `setup()` |
| hydration mismatch, then the content | the browser ran the query again (plain Vue SSR transfers no data) | transfer the answer yourself, or use Nuxt |
| `<Suspense> is an experimental feature` warning in the browser | async `setup()` needs `<Suspense>` on the client | wrap the async component; the warning is Vue's |

## Content

| Symptom | Cause | Fix |
|---|---|---|
| `data.node` is `null` | wrong alias, other siteaccess, or not readable by this user | check the alias (no leading `/`), the client's `siteaccess`, the role *Anonymous* |
| `ExpRichText` renders nothing | `xml` is `null` or empty, or the query did not ask for `body { xml }` | ask for `xml` of the field |
| internal links render as plain text | links stored with `url_id`/`node_id`/`object_id` need `links` or `resolveLink` | ask for `links { urlId nodeId objectId href anchor }` next to `xml` and pass `:links`, or pass `resolveLink` |
| a heading renders as `<div data-custom="...">` | the XML is not Exponential's stored format | pass the `xml` field as stored |
| `ExpImage` renders nothing | the alias was not in `variations(aliases: ...)`, or its URL is not `http(s)` or a path | add the alias to the query |
| a CORS error in the browser | the site does not allow your origin | `rest.ini [CorsSettings]` on the site |

## Errors

See [errors-and-retries.md](errors-and-retries.md) for what each error means. Quote `error.value.requestId` when you
ask the site's administrators.
