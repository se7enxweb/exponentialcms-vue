// Documents built with @exponentialcms/query, run by the composable.
import assert from 'node:assert/strict';
import { effectScope } from 'vue';
import { createClient } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';
import { useExponentialQuery } from '@exponentialcms/vue';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({
  fallback: (request) => ({
    data: { node: { name: 'News', children: { totalCount: 1, nodes: [{ name: 'Ten minutes of mobility', url: '/news/ten-minutes' }] } } },
    cacheTags: ['ez-all', `pl${String(request.variables?.['id'] ?? '')}`],
  }),
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch });

const q = nodeQuery({ urlAlias: 'news' }, 'name').children({ classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', first: 10 }, 'name url');
const scope = effectScope();
const news = scope.run(() =>
  useExponentialQuery<{ node: { name: string; children: { totalCount: number; nodes: { name: string; url: string }[] } } }>(q.document, q.variables, { client }),
);
assert.ok(news);
await news.ready();
show(q.document, q.variables, news.data.value);
assert.equal(news.data.value?.node.children.nodes[0]?.name, 'Ten minutes of mobility');
// the values went as variables, never into the text
assert.doesNotMatch(q.document, /news/);
assert.deepEqual(site.requests[0]?.variables, q.variables);
scope.stop();
