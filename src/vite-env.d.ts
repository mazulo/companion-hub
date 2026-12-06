/// <reference types="vite-plugin-pwa/react" />

declare module "virtual:guide-metas" {
  /** `meta` block of every guide file, keyed by "./<file>.json". */
  const metas: Record<string, unknown>;
  export default metas;
}
