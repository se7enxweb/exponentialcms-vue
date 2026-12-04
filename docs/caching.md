# Caching and revalidation

**What this is.** How a Vue app caches Exponential content: the `cacheTags` ref, tagging server-rendered pages for a
CDN, purging by webhook, and what the composable does not cache. **When to use it.** Server rendering behind a CDN,
or keeping a browser app from asking twice.

Quick example, the tags of one query:

```ts
import { watch } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const page = useExponentialQuery('{ node(urlAlias: "news") { name } }');
watch(page.cacheTags, (tags) => console.log(tags)); // ['ez-all', 'c58', 'l60', 'pl2', ...]
```

## The composable keeps no cache

`useExponentialQuery()` holds the latest answer of **its own** instance only. Two components asking the same query send
two requests. This is deliberate: caching policy belongs to the app or the framework (Nuxt's `useAsyncData`, a CDN, a
store). The composable gives you what you need to do it right: `cacheTags`.

## Cache tags

Every answer names the purge tags of what it shows: `c<object>`, `l<node>`, `pl<parent>`, `p<path node>`, `ct<class>`,
`s<section>`, `dq` for searches, and `ez-all`. The `cacheTags` ref holds those of the latest answer. Full table:
[exponential-background.md](exponential-background.md#cache-tags).

## Server-rendered pages behind a CDN

Collect the tags of every query a page ran and send them as the CDN's tag header:

```ts
import { inject, type InjectionKey } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

export const PAGE_TAGS: InjectionKey<Set<string>> = Symbol('page-tags');

/** useExponentialQuery() that adds its tags to the page's set once its answer is in. */
export async function useTaggedQuery<T>(document: string, variables?: Record<string, unknown>) {
  const tags = inject(PAGE_TAGS, undefined);
  const q = useExponentialQuery<T>(document, variables);
  await q.ready();
  q.cacheTags.value.forEach((tag) => tags?.add(tag));
  return q;
}
```

```ts
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { cdnCacheTagHeaders } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

declare const PAGE_TAGS: import('vue').InjectionKey<Set<string>>;
const tags = new Set<string>();
const page = createSSRApp({ render: () => h('main') }).use(createExponential(client));
page.provide(PAGE_TAGS, tags);
const html = await renderToString(page);
const headers = { 'Cache-Control': 'public, s-maxage=600', ...cdnCacheTagHeaders(tags, 'cloudflare') };
```

Example 07 runs this. Then purge from a webhook route with `createWebhookReceiver()` of the client (see the client's
webhook guide): an editor publishes, Exponential sends the event, the receiver purges exactly the pages that showed it.

Rules:

- Tag only public pages. A page rendered with a preview token or for a signed-in visitor is private:
  `Cache-Control: private, no-store`, no tags (`makePrivate()` of the client).
- `cdnCacheTagHeaders()` throws `CacheTagOverflowError` when a page shows more tags than one header holds: send that
  page with a short `max-age` instead.
- Give every cached page a lifetime as a safety net (`s-maxage`), in case a webhook is missed.

## In the browser

A browser app benefits most from the server's response cache through persisted queries:
`useExponentialQuery` sends ad-hoc queries; for a persisted one call `client.persisted()` yourself. For an app-wide
cache of answers, use a store (Pinia) keyed by query and variables, and purge it by the tags of a subscription
(`client.subscribe()`), or use Nuxt.

## Nuxt

`@exponentialcms/nuxt` adds `useAsyncData` (no second request in the browser), the Nitro cache with a tag index and
the webhook handler. Use it instead of building the above by hand.
