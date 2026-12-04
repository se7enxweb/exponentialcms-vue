/** ExpImage: an <img> of an image alias of Exponential, on imageAttributes() of the client (safe addresses only). */

import { defineComponent, h, type PropType, type VNode } from 'vue';
import { imageAttributes, type ImageValueLike } from '@exponentialcms/client';

/**
 * An `<img>` of one image alias, with width, height and a `srcset` of other aliases, built on `imageAttributes()` of
 * the client. Renders nothing when the alias was not asked for or its address is not safe (`javascript:`, `data:`).
 * Props: `image`, `alias` (required), `srcSetAliases`, `sizes`, `alt` (fallback), `loading` (`lazy` by default);
 * `decoding="async"` is always set.
 *
 * @example
 * ```ts
 * import { h } from 'vue';
 * import { ExpImage } from '@exponentialcms/vue';
 *
 * // image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
 * const image = { alt: 'Harbour', variations: [{ alias: 'i480', url: '/i480.jpg', width: 480, height: 320 }, { alias: 'i1200', url: '/i1200.jpg', width: 1200, height: 800 }] };
 * const vnode = h(ExpImage, { image, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '100vw' });
 * ```
 */
export const ExpImage = defineComponent({
  name: 'ExpImage',
  props: {
    image: { type: Object as PropType<ImageValueLike | null>, default: null },
    alias: { type: String, required: true },
    srcSetAliases: { type: Array as PropType<string[]>, default: () => [] },
    sizes: { type: String as PropType<string | null>, default: null },
    alt: { type: String as PropType<string | null>, default: null },
    loading: { type: String as PropType<'lazy' | 'eager'>, default: 'lazy' },
  },
  setup(props) {
    return (): VNode | null => {
      const options: { srcSetAliases: string[]; sizes?: string; alt?: string } = { srcSetAliases: props.srcSetAliases };
      if (props.sizes) options.sizes = props.sizes;
      if (props.alt !== null) options.alt = props.alt;
      const attributes = imageAttributes(props.image, props.alias, options);
      if (!attributes) {
        return null;
      }
      return h('img', { ...attributes, loading: props.loading, decoding: 'async' });
    };
  },
});
