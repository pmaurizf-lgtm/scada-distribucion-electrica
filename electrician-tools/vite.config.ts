import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "pwa-192.png", "pwa-512.png", "fonts/*.woff2"],
      manifest: {
        name: "Utilidades del electricista",
        short_name: "Electricista",
        description: "Cálculos eléctricos y conversión de unidades para el móvil",
        lang: "es",
        dir: "ltr",
        display: "standalone",
        orientation: "portrait",
        background_color: "#07090c",
        theme_color: "#07090c",
        start_url: ".",
        scope: ".",
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest,woff2}"],
      },
    }),
  ],
  server: { port: 5174, host: "127.0.0.1", strictPort: true },
  preview: { port: 5174, host: "127.0.0.1", strictPort: true },
})
