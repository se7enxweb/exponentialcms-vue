/** The composable against a real Exponential: EXPONENTIAL_CONTRACT_URL (a demo or test site, read only). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { effectScope } from 'vue';
import { createClient } from '@exponentialcms/client';
import { nodeQuery } from '@exponentialcms/query';
import { useExponentialQuery } from '../src/index.js';

const url = process.env['EXPONENTIAL_CONTRACT_URL'];

test('useExponentialQuery reads the root node of the siteaccess', { skip: url ? false : 'EXPONENTIAL_CONTRACT_URL is not set' }, async () => {
  const client = createClient({ url: url ?? '' });
  const q = nodeQuery<{ node: { id: number; name: string } | null }>({ urlAlias: '' }, 'id name');
  const scope = effectScope();
  const result = scope.run(() => useExponentialQuery<{ node: { id: number; name: string } | null }>(q.document, q.variables, { client }));
  assert.ok(result);
  await result.ready();
  assert.equal(result.error.value, undefined);
  assert.equal(typeof result.data.value?.node?.id, 'number');
  assert.ok((result.data.value?.node?.name ?? '').length > 0);
  assert.ok(result.cacheTags.value.includes('ez-all'), 'the answer carries cache tags');
  scope.stop();
});
