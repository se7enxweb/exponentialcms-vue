/** ExpImage: an <img> of an image alias of Exponential, on imageAttributes() of the client (safe addresses only). */

import { defineComponent, h, type PropType, type VNode } from 'vue';
import { imageAttributes, type ImageValueLike } from '@exponentialcms/client';

/**
 * An image alias with width, height and a srcset of other aliases; renders nothing when the alias was not asked for
 * or its address is not safe (javascript:, data:).
 *
 *   <ExpImage :image="node.image" alias="i1200" :src-set-aliases="['i480', 'i1200']" sizes="100vw" />
 *
 * Ask for the variations in the query: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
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
