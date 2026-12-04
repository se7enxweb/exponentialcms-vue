// Rich text as VNodes: internal links, a router link, embeds, custom tags, heading offset, wrapper tag, unsafe links.
import assert from 'node:assert/strict';
import { createSSRApp, h, type VNodeChild } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { parseRichText } from '@exponentialcms/richtext';
import { ExpRichText, richTextNodes, type RichTextLinkProps, type RichTextRenderers } from '@exponentialcms/vue';
import { show } from '../_mock/site.js';

const xml =
  '<section>' +
  '<header>Training</header>' +
  '<paragraph>Read <link node_id="868">the warm-up</link>, <link href="javascript:alert(1)">not this</link> and <link href="https://example.org/" target="_blank">that</link>.</paragraph>' +
  '<embed object_id="312" view="embed" />' +
  '<custom name="factbox"><paragraph>Drink water.</paragraph></custom>' +
  '</section>';

const render = (node: () => VNodeChild): Promise<string> => renderToString(createSSRApp({ render: node }));

// 1. defaults: a fragment, <a> links, no embeds, custom tags as <div data-custom>
const plain = await render(() => h(ExpRichText, { xml }));
show(plain);
assert.match(plain, /<h1>Training<\/h1>/);
assert.match(plain, /<a href="https:\/\/example\.org\/" target="_blank" rel="noopener noreferrer">that<\/a>/);
assert.doesNotMatch(plain, /javascript:/, 'an unsafe address becomes text without a link');
assert.match(plain, /not this/);
assert.match(plain, /<div data-custom="factbox"><p>Drink water\.<\/p><\/div>/);

// 2. everything your app knows
const renderers: RichTextRenderers = {
  resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined),
  link: (p: RichTextLinkProps, children) => h('a', { href: p.href, class: 'router-link' }, children),
  embed: (e, inline) => h(inline ? 'span' : 'figure', { class: 'embed' }, `object ${e.objectId ?? '?'}`),
  custom: (name, _attributes, children, inline) => h(inline ? 'span' : 'aside', { class: name }, children),
  headingOffset: 1,
};
const rich = await render(() => h(ExpRichText, { xml, tag: 'article', ...renderers }));
show(rich);
assert.match(rich, /^<article>/);
assert.match(rich, /<h2>Training<\/h2>/);
assert.match(rich, /<a href="\/node\/868" class="router-link">the warm-up<\/a>/);
assert.match(rich, /<figure class="embed">object 312<\/figure>/);
assert.match(rich, /<aside class="factbox">/);

// 3. a tag that is not allowed is ignored (no wrapper), and headings never pass h6
const capped = await render(() => h(ExpRichText, { xml: '<section><header>Deep</header></section>', tag: 'script', headingOffset: 9 }));
assert.equal(capped, '<!--[--><h6>Deep</h6><!--]-->');

// 4. a parsed tree in a render function of yours
const nodes = richTextNodes(parseRichText('<section><paragraph>Hello <emphasize>you</emphasize></paragraph></section>'));
assert.equal(await render(() => h('div', nodes)), '<div><p>Hello <em>you</em></p></div>');

// 5. null and empty input render nothing
assert.equal(await render(() => h('div', [h(ExpRichText, { xml: null })])), '<div><!--[--><!--]--></div>');
