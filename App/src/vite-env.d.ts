/// <reference types="vite/client" />

// vite.config.ts で、ビルドするときに埋め込む
declare const __APP_VERSION__: string;
declare const __APP_COMMIT__: string;

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
}
