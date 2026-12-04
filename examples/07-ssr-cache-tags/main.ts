// Server rendering a page that runs two queries, and tagging the page for a CDN with the cache tags of both.
import assert from 'node:assert/strict';
import { createSSRApp, defineComponent, h, type InjectionKey, inject } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { cdnCacheTagHeaders, createClient } from '@exponentialcms/client';
import { createExponential, useExponentialQuery } from '@exponentialcms/vue';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({
  operations: {
    Menu: () => ({ data: { children: { nodes: [{ name: 'Fitness' }, { name: 'Recipes' }] } }, cacheTags: ['ez-all', 'pl2', 'c59', 'c60'] }),
    Article: () => ({ data: { node: { name: 'Ten minutes of mobility' } }, cacheTags: ['ez-all', 'c312', 'l868', 'pl556'] }),
  },
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });

// each query adds its tags to a set the server owns for this request
const TAGS: InjectionKey<Set<string>> = Symbol('page-cache-tags');
function useTaggedQuery<T>(document: string) {
  const tags = inject(TAGS);
  const q = useExponentialQuery<T>(document);
  return { q, ready: async () => {
    await q.ready();
    q.cacheTags.value.forEach((t) => tags?.add(t));
  } };
}

const Menu = defineComponent({
  async setup() {
    const { q, ready } = useTaggedQuery<{ children: { nodes: { name: string }[] } }>('query Menu { children(parentId: 2) { nodes { name } } }');
    await ready();
    return () => h('nav', q.data.value?.children.nodes.map((n) => h('a', n.name)));
  },
});
const Article = defineComponent({
  async setup() {
    const { q, ready } = useTaggedQuery<{ node: { name: string } }>('query Article { node(id: 868) { name } }');
    await ready();
    return () => h('h1', q.data.value?.node.name);
  },
});

const pageTags = new Set<string>();
const app = createSSRApp({ render: () => h('body', [h(Menu), h(Article)]) });
app.use(createExponential(client));
app.provide(TAGS, pageTags);
const html = await renderToString(app);

const headers: Record<string, string> = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=600', ...cdnCacheTagHeaders(pageTags, 'cloudflare') };
show(html, headers);
assert.match(html, /<h1>Ten minutes of mobility<\/h1>/);
assert.equal(headers['Cache-Tag'], 'ez-all,pl2,c59,c60,c312,l868,pl556');
