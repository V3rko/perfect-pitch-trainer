import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/perfect-pitch-trainer/',
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'samples/**/*.mp3'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,mp3}'] },
      manifest: {
        name: 'Perfect Pitch Trainer',
        short_name: 'Pitch',
        description: 'Train your ear to recognise the 7 natural notes.',
        theme_color: '#14161c',
        background_color: '#14161c',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
