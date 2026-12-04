# Performance

**What this is.** What `@exponentialcms/vue` costs, what it saves, and how to keep a Vue app on Exponential fast.
**When to use it.** Pages feel slow, too many requests reach the site, or you plan a large app.

Quick example, one query per page instead of one per component:

```ts
import { useExponentialQuery } from '@exponentialcms/vue';

// one request for the page, its menu and its footer (aliases), shared through props
const page = useExponentialQuery(`{
  page: node(urlAlias: "about") { name }
  menu: children(parentId: 2) { nodes { name url } }
  footer: node(urlAlias: "footer") { name }
}`);
```

## What the package does for you

- **No duplicate sends.** The variables are compared as JSON: setting the same values, or a change and change-back
  before the watcher runs, sends nothing.
- **Aborts.** A change of variables aborts the request on its way, so the browser does not wait for answers it will
  throw away, and the site's PHP worker is freed early.
- **Shallow refs.** `data` and `cacheTags` are `shallowRef`s: a large answer is not made deeply reactive, which saves
  memory and proxy overhead. Replace them, do not mutate them.
- **Render functions.** The components need no template compiler at run time.

## What it costs

`useExponentialQuery()` serializes the variables with `JSON.stringify` on every reactive change of anything the
variables read. Keep variables small (ids, aliases, page numbers), not whole objects.

`ExpRichText` parses the XML on every render. For a long text that re-renders often (a parent re-rendering on every
keystroke), parse once with `computed(() => parseRichText(xml))` and pass `document` instead of `xml`.

## Checklist

1. One query per page or per independent region; use GraphQL aliases.
2. Ask only for the fields you render; `totalCount` costs a count query.
3. Image variations: only the aliases you use.
4. Server rendering behind a CDN tagged with `cacheTags` ([caching.md](caching.md)): a cached page costs the site
   nothing.
5. Persisted queries for public pages (`client.persisted()`): about 1 ms on the site.
6. `enabled` to hold back queries whose inputs are not there yet, instead of sending a query that answers `null`.
7. Anonymous server rendering counts against one IP address's rate limit (120 per minute by default): cache, or use
   a key on the server.
