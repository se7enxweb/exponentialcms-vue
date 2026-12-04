// Variables as a getter: a change sends the query again, aborts the request before, and drops a late answer.
import assert from 'node:assert/strict';
import { effectScope, nextTick, ref } from 'vue';
import { createClient } from '@exponentialcms/client';
import { useExponentialQuery } from '@exponentialcms/vue';
import { mockSite, show } from '../_mock/site.js';

// node 1 answers slowly, node 2 quickly
const site = mockSite({
  operations: {
    Node: (request) => {
      const id = Number(request.variables?.['id']);
      return new Promise((resolve) => setTimeout(() => resolve({ data: { node: { name: `Node ${id}` } }, cacheTags: [`c${id}`] }), id === 1 ? 80 : 5));
    },
  },
});
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch, retry: false });

const id = ref(1);
const scope = effectScope();
const query = scope.run(() =>
  useExponentialQuery<{ node: { name: string } }, { id: number }>('query Node($id: Int) { node(id: $id) { name } }', () => ({ id: id.value }), { client }),
);
assert.ok(query);
assert.equal(query.pending.value, true);

// change it before the first answer came: the first request is aborted, its answer never shows
id.value = 2;
await nextTick();
await query.ready();
show(query.data.value, query.cacheTags.value);
assert.equal(query.data.value?.node.name, 'Node 2');
assert.deepEqual(query.cacheTags.value, ['c2']);
assert.equal(query.error.value, undefined, 'the aborted request is not reported as an error');
await new Promise((resolve) => setTimeout(resolve, 120));
assert.equal(query.data.value?.node.name, 'Node 2', 'a late answer is dropped');

// the same values again send nothing (the variables are compared as JSON)
const before = site.requests.length;
id.value = 2;
await nextTick();
assert.equal(site.requests.length, before);

// stopping the scope aborts what is on its way
id.value = 1;
await nextTick();
scope.stop();
assert.equal(query.pending.value, false);
