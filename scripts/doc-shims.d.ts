// Module shims for the documentation's code blocks: a single-file component imported by an app's entry file.
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent;
  export default component;
}
