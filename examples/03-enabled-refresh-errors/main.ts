// enabled holds the request back; refresh() sends it again; error holds the client's typed error.
import assert from 'node:assert/strict';
import { effectScope, nextTick, ref } from 'vue';
import { createClient, ExponentialGraphQLError, type Middleware } from '@exponentialcms/client';
import { useExponentialQuery } from '@exponentialcms/vue';
import { mockSite, show } from '../_mock/site.js';

let views = 0;
const site = mockSite({
  operations: {
    Views: () => ({ data: { views: ++views } }),
    Secret: () => ({ data: { node: null }, errors: [{ message: 'Not allowed', extensions: { code: 'FORBIDDEN' } }] }),
  },
});
// middleware sees the devtools label of each request as meta.component (the server never does)
const labels: (string | undefined)[] = [];
const recorder: Middleware = { onRequest: (context) => void labels.push(context.meta?.['component']) };
const client = createClient({ url: 'https://cms.example.com', fetch: site.fetch, retry: false, middleware: [recorder] });
const scope = effectScope();

// 1. enabled: nothing until the route parameter is there
const alias = ref<string | null>(null);
const views1 = scope.run(() =>
  useExponentialQuery<{ views: number }>('query Views { views }', () => ({ alias: alias.value }), {
    client,
    enabled: () => alias.value !== null,
    devtoolsLabel: 'ViewCounter',
  }),
);
assert.ok(views1);
await nextTick();
assert.equal(site.requests.length, 0);
assert.equal(views1.pending.value, false);
await views1.refresh(); // sends nothing while disabled
assert.equal(site.requests.length, 0);

alias.value = 'about';
await nextTick();
await views1.ready();
assert.equal(views1.data.value?.views, 1);

// 2. refresh(): the same variables again
await views1.refresh();
assert.equal(views1.data.value?.views, 2);
assert.deepEqual(labels, ['ViewCounter', 'ViewCounter']);
assert.equal(site.requests[0]?.headers.get('meta'), null, 'the label is not sent');

// 3. errors: the client's error in a ref, data kept as it was
const secret = scope.run(() => useExponentialQuery('query Secret { node(id: 5) { name } }', undefined, { client }));
assert.ok(secret);
await secret.ready();
show(secret.error.value);
assert.ok(secret.error.value instanceof ExponentialGraphQLError);
assert.equal(secret.error.value.hasCode('FORBIDDEN'), true);
assert.equal(secret.data.value, undefined);
scope.stop();
