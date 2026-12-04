// The plugin, a page component with useExponentialQuery, the rich text and image components, rendered on the server.
import assert from 'node:assert/strict';
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createClient, gql } from '@exponentialcms/client';
import { createExponential, ExpImage, ExpRichText, useExponentialQuery } from '@exponentialcms/vue';
import { mockSite, show } from '../_mock/site.js';
import { aboutXml, harbour, type PageData } from '../_mock/page.js';

const site = mockSite({
  operations: {
    Page: (request) =>
      request.variables?.['alias'] === 'about'
        ? { data: { node: { name: 'About us', body: { xml: aboutXml }, image: harbour } }, cacheTags: ['ez-all', 'c58', 'l60'] }
        : { data: { node: null } },
  },
});
const client = createClient({ url: 'https://cms.example.com', siteaccess: 'site', fetch: site.fetch });

const Page = gql<PageData, { alias: string }>`
  query Page($alias: String) {
    node(urlAlias: $alias) { name body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }
  }
`;

// An async setup() awaits the first answer, so the server renders the content (in the browser: inside <Suspense>).
const PageView = defineComponent({
  props: { alias: { type: String, required: true } },
  async setup(props) {
    const page = useExponentialQuery(Page, () => ({ alias: props.alias }));
    await page.ready();
    return () => {
      const node = page.data.value?.node;
      if (!node) return h('p', 'Not found');
      return h('article', [
        h('h1', node.name),
        h(ExpImage, { image: node.image, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '100vw' }),
        h(ExpRichText, { xml: node.body.xml, headingOffset: 1, resolveLink: (l: { nodeId?: number }) => (l.nodeId ? `/node/${l.nodeId}` : undefined) }),
      ]);
    };
  },
});

async function render(alias: string): Promise<string> {
  const app = createSSRApp({ render: () => h(PageView, { alias }) });
  app.use(createExponential(client));
  return renderToString(app);
}

const html = await render('about');
show(html);
assert.match(html, /<h1>About us<\/h1>/);
assert.match(html, /<img[^>]+src="https:\/\/cms\.example\.com\/var\/site\/storage\/images\/harbour-1200\.jpg"/);
assert.match(html, /<h2[^>]*>Who we are<\/h2>/);
assert.match(html, /<a href="\/node\/868">ten minutes of mobility<\/a>/);
assert.equal(site.requests[0]?.headers.get('X-Siteaccess'), 'site');

assert.match(await render('missing'), /<p>Not found<\/p>/);
