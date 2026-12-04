// Shared content of the examples: a page as a site with the demo content answers it.
import type { ImageValueLike } from '@exponentialcms/client';

export const aboutXml =
  '<section><header>Who we are</header><paragraph>We write about <strong>fitness</strong>. See <link node_id="868">ten minutes of mobility</link>.</paragraph></section>';

export const harbour: ImageValueLike = {
  alt: 'The harbour at dawn',
  variations: [
    { alias: 'i480', url: 'https://cms.example.com/var/site/storage/images/harbour-480.jpg', width: 480, height: 320 },
    { alias: 'i1200', url: 'https://cms.example.com/var/site/storage/images/harbour-1200.jpg', width: 1200, height: 800 },
  ],
};

export interface PageData {
  node: { name: string; body: { xml: string | null }; image: ImageValueLike | null } | null;
}
