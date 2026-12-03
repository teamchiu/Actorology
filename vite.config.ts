/// <reference types="vitest" />
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isEmulator = env.VITE_USE_EMULATOR === 'true';
  const apiTarget = isEmulator
    ? 'http://127.0.0.1:5001/team-chiu-os/asia-northeast3'
    : (env.VITE_API_BASE_URL || 'https://asia-northeast3-team-chiu-os.cloudfunctions.net');

  return {
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'ACTOROLOGY by TEAM CHIU',
        short_name: 'ACTOROLOGY',
        description: 'Private set-readiness app for actors and TEAM CHIU field operators.',
        theme_color: '#090B0C',
        background_color: '#090B0C',
        display_override: ['standalone', 'fullscreen', 'browser'],
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/me',
        scope: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: false,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['index.html', 'assets/*.{js,css}', 'favicon.svg', 'apple-touch-icon.png', 'icons/*.png'],
        globIgnores: ['**/brand/character.png', 'assets/dashboard-*.js', 'assets/report-*.js',
          'assets/actorDetail-*.js', 'assets/controlCenter-*.js', 'assets/members-*.js', 'assets/healthProfile-*.js'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],

  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    hmr: {
      protocol: 'ws',
      host: '127.0.0.1',
    },
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        secure: false,
      }
    }
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'vendor-firebase';
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'vendor-motion';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-lucide';
          }
        },
      },
    },
  },

  // ─── Vitest Configuration ───────────────────────────────────────────────────
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    globals: true,
    alias: {
      'virtual:pwa-register/react': fileURLToPath(new URL('./src/mocks/pwaRegister.ts', import.meta.url)),
    },
    // Load .env.development for test env vars
    env: {
      VITE_FIREBASE_API_KEY: 'test-fake-key-for-unit-tests',
      VITE_FIREBASE_AUTH_DOMAIN: 'test.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'test-project',
      VITE_FIREBASE_STORAGE_BUCKET: 'test.appspot.com',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
      VITE_FIREBASE_APP_ID: '1:000000000000:web:test000',
      VITE_API_BASE_URL: '',
      VITE_USE_MSW: 'true',
    },
    exclude: [
      '**/node_modules/**',
      '**/.agents/**',
      // Exclude emulator-only tests (require Java + running emulator)
      'src/__tests__/backendAuthProbe.test.ts',
      'src/__tests__/opsExpansion.test.ts',
      'src/__tests__/staffClaimsProbe.test.ts',
      'tests/backend.contract.test.ts',
    ],
  },
  };
});
