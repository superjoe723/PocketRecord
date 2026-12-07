import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

declare const process: { env: Record<string, string | undefined> }

// Deployed under a sub-path of the shared origin (superjoe723.github.io).
// PROBE_BASE controls both the asset base and the PWA scope, so the production
// probe (/PocketRecord/probe/) and the dev probe (/PocketRecord/dev/probe/) stay isolated.
const base = process.env.PROBE_BASE ?? '/PocketRecord/probe/'
const isDev = base.includes('/dev/')

export default defineConfig({
  base,
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __DB_NAME__: JSON.stringify(isDev ? 'pocketrecord-probe-dev' : 'pocketrecord-probe'),
  },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: isDev ? '용돈기입장 프로브 (dev)' : '용돈기입장 프로브',
        short_name: isDev ? '프로브dev' : '프로브',
        description: 'M0 시험용 PWA',
        lang: 'ko',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#fff4c4',
        theme_color: '#fff4c4',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
})
