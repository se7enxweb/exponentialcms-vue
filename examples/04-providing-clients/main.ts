// One client for the app, another for a subtree, the injection key, and the error without any client.
import assert from 'node:assert/strict';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createClient } from '@exponentialcms/client';
import { createExponential, EXPONENTIAL_CLIENT, provideExponential, useExponentialClient, useExponentialQuery, type QueryClient } from '@exponentialcms/vue';
import { mockSite, show } from '../_mock/site.js';

const site = mockSite({
  operations: { Where: (request) => ({ data: { siteaccess: { name: request.headers.get('X-Siteaccess') ?? 'host' } } }) },
});
const english = createClient({ url: 'https://cms.example.com', siteaccess: 'site', fetch: site.fetch });

const Where = defineComponent({
  async setup() {
    const q = useExponentialQuery<{ siteaccess: { name: string } }>('query Where { siteaccess { name } }');
    await q.ready();
    return () => h('span', q.data.value?.siteaccess.name ?? '?');
  },
});
// everything below this component reads the German siteaccess
const German = defineComponent({
  setup(_props, { slots }) {
    provideExponential(english.with({ siteaccess: 'ger' }));
    return () => h('section', slots['default']?.());
  },
});

const app = createSSRApp({ render: () => h('main', [h(Where), h(German, null, { default: () => h(Where) })]) });
app.use(createExponential(english));
const html = await renderToString(app);
show(html);
assert.equal(html, '<main><span>site</span><section><span>ger</span></section></main>');

// the injection key directly (a test, or a framework plugin of your own)
const fake = { execute: async () => ({ data: { siteaccess: { name: 'fake' } }, cacheTags: [] }) } as unknown as QueryClient;
const viaKey = createSSRApp({ render: () => h(Where) });
viaKey.provide(EXPONENTIAL_CLIENT, fake);
assert.equal(await renderToString(viaKey), '<span>fake</span>');

// useExponentialClient() in a component
const Probe = defineComponent({
  setup() {
    const client = useExponentialClient();
    return () => h('i', client === fake ? 'same' : 'other');
  },
});
const probeApp = createSSRApp({ render: () => h(Probe) });
probeApp.provide(EXPONENTIAL_CLIENT, fake);
assert.equal(await renderToString(probeApp), '<i>same</i>');

// no client anywhere: a clear error
await assert.rejects(renderToString(createSSRApp({ render: () => h(Where) })), /No Exponential client/);
