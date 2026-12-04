import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSSRApp, defineComponent, effectScope, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import type { ClientResult, RequestOptions } from '@exponentialcms/client';
import { parseRichText } from '@exponentialcms/richtext';
import { createExponential, ExpImage, ExpRichText, provideExponential, richTextNodes, useExponentialClient, useExponentialQuery, type QueryClient } from '../src/index.js';

interface Call {
  variables: Record<string, unknown> | undefined;
  signal: AbortSignal | undefined;
  resolve: (data: unknown, tags?: string[]) => void;
  reject: (error: unknown) => void;
}

/** A client whose answers the test hands out by hand, in any order. */
function manualClient() {
  const calls: Call[] = [];
  const client: QueryClient = {
    execute: <TData>(_document: string, variables?: Record<string, unknown>, options?: RequestOptions) =>
      new Promise<ClientResult<TData>>((resolve, reject) => {
        calls.push({
          variables: variables === undefined ? undefined : (JSON.parse(JSON.stringify(variables)) as Record<string, unknown>),
          signal: options?.signal,
          resolve: (data, tags = ['ez-all']) => resolve({ data: data as TData, cacheTags: tags } as ClientResult<TData>),
          reject,
        });
      }),
  } as QueryClient;
  return { client, calls };
}

/** A client that answers at once with the variables it got. */
const echoClient: QueryClient = {
  execute: async <TData>(_document: string, variables?: Record<string, unknown>) =>
    ({ data: { node: { name: `node ${String(variables?.['id'] ?? 'root')}` } } as TData, cacheTags: ['ez-all', 'c1'] }) as ClientResult<TData>,
} as QueryClient;

const settle = async () => {
  await nextTick();
  await new Promise((resolve) => setImmediate(resolve));
};

test('the composable follows its variables, aborts the request before and drops stale answers', async () => {
  const { client, calls } = manualClient();
  const id = ref(1);
  const scope = effectScope();
  const q = scope.run(() => useExponentialQuery<{ n: number }>('query ($id: Int) { node(id: $id) { id } }', () => ({ id: id.value }), { client }));
  assert.ok(q);
  await settle();
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0]?.variables, { id: 1 });
  assert.equal(q.pending.value, true);

  id.value = 2;
  await settle();
  assert.equal(calls.length, 2);
  assert.equal(calls[0]?.signal?.aborted, true, 'the first request is aborted');
  assert.deepEqual(calls[1]?.variables, { id: 2 });

  calls[1]?.resolve({ n: 2 }, ['ez-all', 'c2']);
  await settle();
  calls[0]?.resolve({ n: 1 }, ['ez-all', 'c1']);
  await settle();
  assert.deepEqual(q.data.value, { n: 2 }, 'the stale answer does not win');
  assert.deepEqual(q.cacheTags.value, ['ez-all', 'c2']);
  assert.equal(q.pending.value, false);

  id.value = 2;
  await settle();
  assert.equal(calls.length, 2, 'the same variables are not sent again');
  scope.stop();
});

test('a reactive object and a ref work as variables too', async () => {
  const { client, calls } = manualClient();
  const vars = ref({ id: 5 });
  const scope = effectScope();
  scope.run(() => useExponentialQuery('q', vars, { client }));
  await settle();
  vars.value.id = 6;
  await settle();
  assert.deepEqual(calls.map((c) => c.variables), [{ id: 5 }, { id: 6 }], 'a change deep inside is seen');
  scope.stop();
});

test('errors land in error, and the next answer clears them', async () => {
  const { client, calls } = manualClient();
  const scope = effectScope();
  const q = scope.run(() => useExponentialQuery('q', undefined, { client }));
  assert.ok(q);
  await settle();
  calls[0]?.reject(new Error('boom'));
  await settle();
  assert.equal((q.error.value as Error).message, 'boom');
  assert.equal(q.pending.value, false);
  const again = q.refresh();
  await settle();
  calls[1]?.resolve({ ok: true });
  await again;
  assert.equal(q.error.value, undefined);
  assert.deepEqual(q.data.value, { ok: true });
  scope.stop();
});

test('enabled holds the request back until it turns true', async () => {
  const { client, calls } = manualClient();
  const enabled = ref(false);
  const scope = effectScope();
  scope.run(() => useExponentialQuery('q', { id: 1 }, { client, enabled }));
  await settle();
  assert.equal(calls.length, 0);
  enabled.value = true;
  await settle();
  assert.equal(calls.length, 1);
  scope.stop();
});

test('stopping the scope aborts the request on its way and ignores its answer', async () => {
  const { client, calls } = manualClient();
  const scope = effectScope();
  const q = scope.run(() => useExponentialQuery('q', { id: 1 }, { client }));
  assert.ok(q);
  await settle();
  scope.stop();
  assert.equal(calls[0]?.signal?.aborted, true);
  calls[0]?.resolve({ late: true });
  await settle();
  assert.equal(q.data.value, undefined);
  assert.equal(q.pending.value, false);
});

test('the plugin gives the client to the components, and ready() serves SSR', async () => {
  const Page = defineComponent({
    async setup() {
      const q = useExponentialQuery<{ node: { name: string } }>('query ($id: Int) { node(id: $id) { name } }', { id: 7 });
      await q.ready();
      return () => h('h1', q.data.value?.node.name ?? '');
    },
  });
  const app = createSSRApp(Page).use(createExponential(echoClient));
  assert.equal(await renderToString(app), '<h1>node 7</h1>');
});

test('provideExponential gives a client to the children; none at all throws', async () => {
  const Child = defineComponent({ setup: () => () => h('p', useExponentialClient() === echoClient ? 'mine' : 'other') });
  const Parent = defineComponent({
    setup() {
      provideExponential(echoClient);
      return () => h(Child);
    },
  });
  assert.equal(await renderToString(createSSRApp(Parent)), '<p>mine</p>');
  const Lost = defineComponent({ setup: () => () => h('p', String(useExponentialClient())) });
  await assert.rejects(renderToString(createSSRApp(Lost)), /No Exponential client/);
});

const XML = `<?xml version="1.0" encoding="utf-8"?>
<section xmlns:custom="http://ez.no/namespaces/ezpublish3/custom/" xmlns:xhtml="http://ez.no/namespaces/ezpublish3/xhtml/">
<section><header>Title &lt;script&gt;</header>
<paragraph align="center">Hello <strong>bold</strong> <emphasize>it</emphasize> &lt;img src=x onerror=alert(1)&gt;
<link href="javascript:alert(1)">bad</link> <link href="https://example.com" target="_blank" xhtml:title="t">good</link>
<link node_id="42">inner</link></paragraph>
<ul><li><paragraph>one</paragraph></li><li><paragraph>two</paragraph></li></ul>
<table><tr><th><paragraph>h</paragraph></th><td xhtml:colspan="2"><paragraph>c</paragraph></td></tr></table>
<literal>&lt;b&gt;code&lt;/b&gt;</literal>
<custom name="factbox"><paragraph>fact</paragraph></custom>
</section></section>`;

test('ExpRichText renders the tree as elements: text is escaped, unsafe links lose their href', async () => {
  const html = await renderToString(h(ExpRichText, { xml: XML, resolveLink: (l: { nodeId?: number }) => (l.nodeId ? `/node/${l.nodeId}` : undefined) }));
  assert.match(html, /<h1>Title &lt;script&gt;<\/h1>/);
  assert.match(html, /<p class="text-center">Hello <strong>bold<\/strong> <em>it<\/em> &lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /javascript:/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /bad/);
  assert.match(html, /<a href="https:\/\/example.com" target="_blank" rel="noopener noreferrer" title="t">good<\/a>/);
  assert.match(html, /<a href="\/node\/42">inner<\/a>/);
  assert.match(html, /<ul><li><p>one<\/p><\/li><li><p>two<\/p><\/li><\/ul>/);
  assert.match(html, /<th><p>h<\/p><\/th><td colspan="2"><p>c<\/p><\/td>/);
  assert.match(html, /<pre>&lt;b&gt;code&lt;\/b&gt;<\/pre>/);
  assert.match(html, /<div data-custom="factbox"><p>fact<\/p><\/div>/);
});

test('ExpRichText takes renderers, a tree, a heading offset and a wrapping tag', async () => {
  const html = await renderToString(h(ExpRichText, {
    document: parseRichText(XML),
    tag: 'article',
    headingOffset: 1,
    link: (props: { href: string }, children: unknown[]) => h('router-link', { to: props.href }, children as string[]),
    custom: (name: string) => h('aside', name),
  }));
  assert.match(html, /^<article><h2>/);
  assert.match(html, /<router-link to="https:\/\/example.com">good<\/router-link>/);
  assert.match(html, /<aside>factbox<\/aside>/);
  assert.doesNotMatch(html, /node\/42/, 'a link into the site without a resolver keeps its text only');
  const bad = await renderToString(h(ExpRichText, { xml: '<section><paragraph>x</paragraph></section>', tag: 'div onclick=x' }));
  assert.equal(bad, '<!--[--><p>x</p><!--]-->', 'a tag that is not a plain element name is ignored');
  assert.equal(richTextNodes(parseRichText('')).length, 0);
});

const IMAGE = {
  alt: 'A cat',
  variations: [
    { alias: 'small', url: '/var/small.jpg', width: 480, height: 320 },
    { alias: 'large', url: 'https://cdn.example.com/large.jpg', width: 1200, height: 800 },
    { alias: 'evil', url: 'javascript:alert(1)', width: 10, height: 10 },
  ],
};

test('ExpImage renders a safe <img> with a srcset, and nothing for an unsafe or missing alias', async () => {
  const html = await renderToString(h(ExpImage, { image: IMAGE, alias: 'large', srcSetAliases: ['small', 'large', 'evil'], sizes: '100vw' }));
  assert.match(html, /^<img /);
  assert.match(html, /src="https:\/\/cdn.example.com\/large.jpg"/);
  assert.match(html, /alt="A cat"/);
  assert.match(html, /width="1200"/);
  assert.match(html, /srcset="\/var\/small.jpg 480w, https:\/\/cdn.example.com\/large.jpg 1200w"/);
  assert.match(html, /sizes="100vw"/);
  assert.match(html, /loading="lazy"/);
  assert.equal(await renderToString(h(ExpImage, { image: IMAGE, alias: 'evil' })), '<!---->');
  assert.equal(await renderToString(h(ExpImage, { image: IMAGE, alias: 'none' })), '<!---->');
  assert.match(await renderToString(h(ExpImage, { image: { variations: IMAGE.variations }, alias: 'small', alt: 'fallback' })), /alt="fallback"/);
});

test('enabled turning false aborts the request on its way, drops its answer, and refresh() waits for it', async () => {
  const { client, calls } = manualClient();
  const enabled = ref(true);
  const scope = effectScope();
  const q = scope.run(() => useExponentialQuery('q', { id: 1 }, { client, enabled }));
  assert.ok(q);
  await settle();
  assert.equal(calls.length, 1);
  enabled.value = false;
  await settle();
  assert.equal(calls[0]?.signal?.aborted, true, 'turning it off aborts');
  assert.equal(q.pending.value, false);
  calls[0]?.resolve({ late: true });
  await settle();
  assert.equal(q.data.value, undefined, 'the answer from before is dropped');
  await q.refresh();
  assert.equal(calls.length, 1, 'refresh() sends nothing while disabled');
  enabled.value = true;
  await settle();
  assert.equal(calls.length, 2);
  scope.stop();
});

test('ExpRichText wraps only in allowed elements and keeps headings h1 to h6', async () => {
  const xml = '<section><section><header>T</header><paragraph>x</paragraph></section></section>';
  for (const tag of ['script', 'iframe', 'a', 'svg']) {
    assert.doesNotMatch(await renderToString(h(ExpRichText, { xml, tag })), new RegExp(`<${tag}`), `${tag} is not a wrapper`);
  }
  assert.match(await renderToString(h(ExpRichText, { xml, tag: 'section' })), /^<section><h1>/);
  assert.match(await renderToString(h(ExpRichText, { xml, headingOffset: Number.NaN })), /<h1>T<\/h1>/);
  assert.match(await renderToString(h(ExpRichText, { xml, headingOffset: Number.POSITIVE_INFINITY })), /<h1>T<\/h1>/);
  assert.match(await renderToString(h(ExpRichText, { xml, headingOffset: 99 })), /<h6>T<\/h6>/);
  assert.match(await renderToString(h(ExpRichText, { xml, headingOffset: -9 })), /<h1>T<\/h1>/);
  assert.match(await renderToString(h(ExpRichText, { xml, headingOffset: 1.7 })), /<h2>T<\/h2>/);
});

test('devtoolsLabel goes to each request as meta.component, next to requestOptions; no label, no meta', async () => {
  const seen: unknown[] = [];
  const client: QueryClient = {
    execute: async <TData>(_document: string, _variables?: Record<string, unknown>, options?: RequestOptions) => {
      const { signal, ...rest } = options ?? {};
      seen.push({ ...rest, signal: signal instanceof AbortSignal });
      return { data: {} as TData, cacheTags: [] } as unknown as ClientResult<TData>;
    },
  } as QueryClient;
  const scope = effectScope();
  scope.run(() => {
    useExponentialQuery('{ a }', undefined, { client, devtoolsLabel: 'ArticleList' });
    useExponentialQuery('{ a }', undefined, {
      client,
      devtoolsLabel: 'Menu',
      requestOptions: { operationName: 'A', meta: { label: 'top', component: 'replaced' } } as Omit<RequestOptions, 'signal'>,
    });
    useExponentialQuery('{ a }', undefined, { client, requestOptions: { headers: { 'X-A': '1' } } });
  });
  await settle();
  scope.stop();
  assert.deepEqual(seen, [
    { meta: { component: 'ArticleList' }, signal: true },
    { operationName: 'A', meta: { label: 'top', component: 'Menu' }, signal: true },
    { headers: { 'X-A': '1' }, signal: true },
  ]);
});

test('ExpRichText and richTextNodes take link addresses from the links of the GraphQL answer', async () => {
  const body = '<section><paragraph><link url_id="12">site</link> <link node_id="60" anchor_name="team">team</link> <link node_id="77">secret</link> <link object_id="9">bad</link></paragraph></section>';
  // Vue's server renderer marks fragments with comments: left out for the comparison
  const markup = async (vnode: Parameters<typeof renderToString>[0]): Promise<string> => (await renderToString(vnode)).replace(/<!--[[\]]-->/g, '');
  const links = [
    { urlId: 12, url: 'https://exponential.earth/', href: 'https://exponential.earth/', anchor: null },
    { nodeId: 60, objectId: 59, href: 'https://example.com/news#team', anchor: 'team' },
    { nodeId: 77, href: null },
    { objectId: 9, href: 'javascript:alert(1)' },
  ];
  assert.equal(
    await markup(h(ExpRichText, { xml: body, links })),
    '<p><a href="https://exponential.earth/">site</a> <a href="https://example.com/news#team">team</a> secret bad</p>',
  );
  assert.equal(
    await markup(h(ExpRichText, { xml: body, links, resolveLink: (l: { nodeId?: number }) => (l.nodeId === 60 ? '/news' : undefined) })),
    '<p><a href="https://exponential.earth/">site</a> <a href="/news#team">team</a> secret bad</p>',
    'resolveLink wins, undefined falls back to links',
  );
  assert.equal(await markup(h(ExpRichText, { xml: body })), '<p>site team secret bad</p>', 'no links, no resolver: text only');
  const nodes = richTextNodes(parseRichText(body), { links });
  assert.match(await renderToString(h('div', nodes)), /<a href="https:\/\/exponential.earth\/">site<\/a>/);
});
