import solid from "@solidjs/vite-plugin"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [
    solid(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "favicon.ico", "apple-touch-icon.png"],
      manifest: {
        name: "Pizza Pi",
        short_name: "Pizza Pi",
        description:
          "Get the most dough for your dough! Calculate price per slice, per square inch and compare your builds to find the best deals.",
        start_url: "./",
        scope: "./",
        display: "standalone",
        theme_color: "#d6392b",
        background_color: "#fff6e4",
        lang: "en",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "favicon.svg", sizes: "any", type: "image/svg+xml" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2,webmanifest}"],
        navigateFallback: "index.html",
      },
    }),
  ],
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  server: { host: "127.0.0.1", port: 5173 },
  test: { include: ["src/**/*.test.ts"], environment: "node" },
})
