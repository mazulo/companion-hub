import { VitePWA } from "vite-plugin-pwa";

export const pwa = () =>
  VitePWA({
    registerType: "prompt",
    includeAssets: ["icon.svg", "icons/apple-touch-icon.png"],
    manifest: {
      name: "Companion Hub",
      short_name: "Companion",
      description: "Pocket guides for games, with progress you can take offline.",
      theme_color: "#0f1115",
      background_color: "#0f1115",
      display: "standalone",
      orientation: "portrait",
      start_url: "/",
      scope: "/",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    workbox: {
      // App shell and every guide chunk are precached, so all guides work offline after the first visit.
      globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
      // Maps can be large. They are cached the first time each one is opened instead.
      globIgnores: ["maps/**"],
      cleanupOutdatedCaches: true,
      // Control the page on the very first visit, so maps opened then are cached too.
      clientsClaim: true,
      runtimeCaching: [
        {
          urlPattern: ({ url }) => url.pathname.startsWith("/maps/"),
          handler: "CacheFirst",
          options: {
            cacheName: "maps",
            expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 180 },
            cacheableResponse: { statuses: [200] },
            plugins: [
              {
                // Only real images. An HTML fallback page must never be stored as a map.
                cacheWillUpdate: async ({ response }) =>
                  response.headers.get("content-type")?.startsWith("image/") ? response : null,
              },
            ],
          },
        },
      ],
    },
  });
