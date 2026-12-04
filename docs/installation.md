# Installation

**What this is.** How to add `@exponentialcms/vue` and its peers to a project with each package manager, what each
runtime and build tool needs, and how to install before the npm release. **When to use it.** Setting up a project.

Quick example:

```bash
npm install vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue` |
| pnpm | `pnpm add vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue` |
| Yarn | `yarn add vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue` |
| Bun | `bun add vue @exponentialcms/client @exponentialcms/richtext @exponentialcms/vue` |
| Deno | `deno add npm:vue npm:@exponentialcms/client npm:@exponentialcms/richtext npm:@exponentialcms/vue` |

`vue`, `@exponentialcms/client` and `@exponentialcms/richtext` are **peer dependencies**: your app installs them once,
and this package uses the same copies. It has no dependencies of its own.

### Before the first npm release

Install all three Exponential packages from GitHub. Each builds itself on install (its `prepare` script):

```bash
npm install github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-richtext github:se7enxweb/exponentialcms-vue
```

With pnpm, Yarn or Bun use the same `github:` specifiers. Pin commits for reproducible builds
(`github:se7enxweb/exponentialcms-vue#<commit>`).

## Peer versions

| Peer | Range | Notes |
|---|---|---|
| `vue` | `^3.4.0` | built and tested with 3.5 |
| `@exponentialcms/client` | `^1.0.0` | |
| `@exponentialcms/richtext` | `^1.0.0` | `ExpRichText` and `richTextNodes()` parse with it |

## Runtimes and tools

| Where | Tested in CI | Notes |
|---|---|---|
| Node.js 20, 22, 24 (SSR, tests) | yes, every push | `vue/server-renderer` in the examples |
| Vite (browser builds) | no | plain ESM, no SFC files in the package: nothing to configure |
| webpack, Rollup, esbuild | no | the same |
| Nuxt 3 | no | use `@exponentialcms/nuxt`, which builds on this package |
| Bun, Deno | no | standard ESM |
| browsers | no | current Chrome, Edge, Firefox, Safari; needs CORS on the site |

"No" means: the package uses only Vue's public API and standard JavaScript, but CI does not run there.

## Module formats

| Import | Resolves to |
|---|---|
| `import { useExponentialQuery } from '@exponentialcms/vue'` | `dist/esm/index.js` with types |
| `require('@exponentialcms/vue')` | `dist/cjs/index.js` with types |

The package is `sideEffects: false`. The components are render functions (no `.vue` files), so no SFC plugin or
compiler is involved and Nuxt can register them as they are.

## TypeScript

Strict mode works. The components are typed through `defineComponent`, so Volar (Vue - Official) checks their props
in templates. Recommended `compilerOptions`: `"moduleResolution": "bundler"` (Vite) or `"nodenext"` (Node SSR),
`"strict": true`.
