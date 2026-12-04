# Queries with useExponentialQuery (deep dive)

**What this is.** Everything about the composable: its life cycle, how it reads variables, aborting and dropping
stale answers, `enabled`, `refresh()` and `ready()`, scopes, and patterns for lists, pagination and dependent
queries. **When to use it.** Any component that reads content.

Quick example:

```ts
import { useExponentialQuery } from '@exponentialcms/vue';

const { data, error, pending, cacheTags, refresh, ready } = useExponentialQuery<{ node: { name: string } | null }, { id: number }>(
  'query ($id: Int) { node(id: $id) { name } }',
  () => ({ id: props.id }),
);
```

## Life cycle

```text
setup() ──> watcher (immediate) ──> enabled? ──yes──> run(variables) ──> client.execute(document, variables, { signal })
                 ^                       │                                   │
                 │                       no ──> stop(): abort, drop          ├─ answer, still current ──> data, cacheTags
   variables or enabled change ──────────┘                                   ├─ error, still current ──> error
                                                                             └─ not current any more ──> dropped
unmount / scope.stop() ──> stop(): abort, drop
```

Each run increases a sequence number. Only the run with the latest number may write `data`, `cacheTags`, `error` and
`pending`. Starting a run aborts the previous request through its `AbortController`.

## Variables

| Given as | Re-runs when |
|---|---|
| `undefined` (no variables) | never by itself; `refresh()` |
| a plain object | never by itself (it is a constant) |
| a ref | the ref, or anything inside it, changes |
| a reactive object | any property, at any depth, changes |
| a getter | anything it reads changes |

The composable watches a key made of `enabled` and `JSON.stringify(variables)`. Consequences:

- deep changes are seen without `deep: true`;
- equal values never send twice, even after a change and change-back within one tick;
- values that JSON cannot represent (a `Date` becomes a string, `undefined` properties disappear, a `Map` becomes
  `{}`) are compared in their JSON form, and sent by the client as JSON anyway.

## enabled

```ts
import { computed } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

declare const route: { params: Record<string, string | undefined> };
const alias = computed(() => route.params['alias']);
const page = useExponentialQuery('query ($alias: String) { node(urlAlias: $alias) { name } }', () => ({ alias: alias.value }), {
  enabled: () => alias.value !== undefined,
});
```

Turning it false aborts the request on its way and drops its answer; `pending` becomes false. Turning it true sends
the query with the current variables.

## refresh() and ready()

- `refresh()` sends the query again (also with unchanged variables) and resolves when it settled. While disabled it
  sends nothing. It never rejects.
- `ready()` resolves when the request on its way settled, or at once when there is none. It never rejects. Use it
  in an async `setup()` for SSR, and in tests.

## Patterns

**Pagination with cursors**: keep the cursor in a ref; append pages yourself, since `data` holds one answer.

```ts
import { ref, watch } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

interface Page { children: { nodes: { name: string }[]; pageInfo: { endCursor: string | null; hasNextPage: boolean } } }
const after = ref<string | null>(null);
const items = ref<string[]>([]);
const list = useExponentialQuery<Page>(
  'query ($after: String) { children(parentId: 2, first: 20, after: $after) { nodes { name } pageInfo { endCursor hasNextPage } } }',
  () => ({ after: after.value }),
);
watch(list.data, (page) => {
  if (page) items.value.push(...page.children.nodes.map((n) => n.name));
});
const more = () => {
  const cursor = list.data.value?.children.pageInfo.endCursor;
  if (cursor) after.value = cursor;
};
```

**Dependent queries**: the second waits for the first with `enabled`.

```ts
import { computed } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const page = useExponentialQuery<{ node: { mainLocation: { id: number } | null } | null }>('{ node(urlAlias: "news") { mainLocation { id } } }');
const parent = computed(() => page.data.value?.node?.mainLocation?.id);
const children = useExponentialQuery('query ($p: Int!) { children(parentId: $p) { nodes { name } } }', () => ({ p: parent.value ?? 0 }), {
  enabled: () => parent.value !== undefined,
});
```

**Search as you type**: debounce the input into the ref the variables read; the composable aborts what is outdated.

**Several sites**: pass `options.client` per query, or `provideExponential()` per subtree.

**Naming queries for the devtools**: `{ devtoolsLabel: 'ArticleList' }` groups the requests of this composable under
that name in `@exponentialcms/devtools` (sent as `meta.component`, seen only by client middleware).

## Outside components

```ts
import { effectScope } from 'vue';
import { useExponentialQuery } from '@exponentialcms/vue';

const scope = effectScope();
const settings = scope.run(() => useExponentialQuery('{ siteaccess { name languages } }', undefined, { client }));
// later
scope.stop();
```

Without a component and without a scope, nothing aborts the request or stops the watcher.

## Limits

- The document is fixed for the composable's life.
- One answer at a time: no list accumulation, no cache, no deduplication across components.
- No `errors` of partial answers (`allowPartial`) are exposed; use the client directly when you need them.
- `requestOptions.signal` cannot be set; the composable owns the signal.
