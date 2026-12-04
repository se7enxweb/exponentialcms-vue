/**
 * @exponentialcms/vue: Vue 3 integration for Exponential.
 *
 *   app.use(createExponential(client));
 *   const { data } = useExponentialQuery('query ($id: Int) { node(id: $id) { name } }', () => ({ id: props.id }));
 *
 * The components are plain render functions (no SFC compiler), so @exponentialcms/nuxt can register them as they are.
 */
export { createExponential, EXPONENTIAL_CLIENT, provideExponential, useExponentialClient } from './context.js';
export type { QueryClient } from './context.js';
export { useExponentialQuery } from './query.js';
export type { ExponentialQuery, ExponentialQueryOptions } from './query.js';
export { ExpRichText, richTextNodes } from './richtext.js';
export type { RichTextLinkProps, RichTextRenderers } from './richtext.js';
export { ExpImage } from './image.js';
