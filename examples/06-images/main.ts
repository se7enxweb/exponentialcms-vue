// ExpImage: one alias with width, height and a srcset; nothing for a missing alias or an unsafe address.
import assert from 'node:assert/strict';
import { createSSRApp, h, type VNodeChild } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { ExpImage } from '@exponentialcms/vue';
import { show } from '../_mock/site.js';
import { harbour } from '../_mock/page.js';

const render = (node: () => VNodeChild): Promise<string> => renderToString(createSSRApp({ render: node }));

const img = await render(() => h(ExpImage, { image: harbour, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '(min-width: 60em) 50vw, 100vw' }));
show(img);
assert.match(img, /src="https:\/\/cms\.example\.com\/var\/site\/storage\/images\/harbour-1200\.jpg"/);
assert.match(img, /alt="The harbour at dawn"/);
assert.match(img, /width="1200" height="800"/);
assert.match(img, /srcset="[^"]*harbour-480\.jpg 480w, [^"]*harbour-1200\.jpg 1200w"/);
assert.match(img, /sizes="\(min-width: 60em\) 50vw, 100vw"/);
assert.match(img, /loading="lazy" decoding="async"/);

// eager loading for the image at the top of a page
assert.match(await render(() => h(ExpImage, { image: harbour, alias: 'i480', loading: 'eager' })), /loading="eager"/);
// the alt prop is the fallback for an image without alternative text
assert.match(await render(() => h(ExpImage, { image: { ...harbour, alt: '' }, alias: 'i480', alt: 'Harbour' })), /alt="Harbour"/);
// nothing at all: an alias that was not asked for, a javascript: address, no image
assert.equal(await render(() => h(ExpImage, { image: harbour, alias: 'i2400' })), '<!---->');
assert.equal(await render(() => h(ExpImage, { image: { variations: [{ alias: 'a', url: 'javascript:alert(1)', width: 1, height: 1 }] }, alias: 'a' })), '<!---->');
assert.equal(await render(() => h(ExpImage, { image: null, alias: 'i480' })), '<!---->');
