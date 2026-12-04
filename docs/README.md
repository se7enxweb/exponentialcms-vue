# Documentation of @exponentialcms/vue

**What this is.** The map of every page about `@exponentialcms/vue`, the Vue 3 integration for Exponential: a plugin
that provides the client, a query composable, and rich text and image components. **When to use it.** Start here.

Quick example:

```ts
import { createClient } from '@exponentialcms/client';
import { createExponential } from '@exponentialcms/vue';

app.use(createExponential(createClient({ url: 'https://www.example.com', siteaccess: 'site' })));
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to this package** | [getting-started.md](getting-started.md), [guide.md](guide.md), [examples 01 to 03](../examples/README.md), [exponential-background.md](exponential-background.md), [glossary.md](glossary.md) |
| **a framework developer** (Vue SSR, Vite, Nuxt modules, component libraries) | [queries.md](queries.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [rich-text.md](rich-text.md), [providing-clients.md](providing-clients.md), [caching.md](caching.md), [testing.md](testing.md) |
| **operations** | [security.md](security.md), [performance.md](performance.md), [caching.md](caching.md), [troubleshooting.md](troubleshooting.md), [exponential-background.md](exponential-background.md) |
| **a maintainer** | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md), [testing.md](testing.md) |

## All pages

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour, step by step |
| [guide.md](guide.md) | a one-page tour of the whole package |
| [installation.md](installation.md) | package managers, peers, tools, module formats |
| [configuration.md](configuration.md) | every option and prop, with type, default and example |
| [api-reference.md](api-reference.md) | every export, generated from the source |
| [queries.md](queries.md) | the composable in depth: life cycle, variables, patterns |
| [rich-text.md](rich-text.md) | `ExpRichText` element by element, renderers |
| [images.md](images.md) | `ExpImage` |
| [providing-clients.md](providing-clients.md) | plugin, providers, injection key |
| [authentication.md](authentication.md) | credentials in a Vue app |
| [errors-and-retries.md](errors-and-retries.md) | the `error` ref, aborts, retries |
| [caching.md](caching.md) | cache tags, CDN tagging, revalidation |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | SPA, Vue SSR, static generation, edge |
| [i18n.md](i18n.md) | languages and siteaccesses |
| [testing.md](testing.md) | fakes, the mock, scopes |
| [security.md](security.md) | what the package does and what you must do |
| [performance.md](performance.md) | costs and the checklist |
| [troubleshooting.md](troubleshooting.md) | symptom, cause, fix |
| [faq.md](faq.md) | short answers |
| [exponential-background.md](exponential-background.md) | the server: end point, keys, siteaccesses, content model, datatypes, cache tags, events, webhooks |
| [glossary.md](glossary.md) | the terms these pages use |
| [upgrading.md](upgrading.md) | versions and deprecation policy |
| [maintainers.md](maintainers.md) | architecture, build, CI, extending, releasing |

TypeScript blocks are compiled in CI against the built package; Vue single-file-component blocks are shown as you
would write them and are exercised by the examples as render functions.
