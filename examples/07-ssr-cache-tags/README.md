# 07: Cache tags of a server-rendered page

**Shows:** the `cacheTags` ref, collected from every query of a page during server rendering and written as a CDN tag
header with `cdnCacheTagHeaders()` of the client.

```bash
npm run build && npm run examples -- 07
```

A webhook receiver (`createWebhookReceiver()` of the client) then purges the CDN by the tags of each content event.
Never tag a page rendered with a preview token or for a signed-in visitor: make it private instead. See
[docs/caching.md](../../docs/caching.md).
