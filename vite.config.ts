/// <reference types="vitest" />
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, loadEnv, type Manifest } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { todayCopy } from './src/components/dashboard/todayCopy'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  let outputDir: string;
  const env = loadEnv(mode, process.cwd(), '');
  const isEmulator = env.VITE_USE_EMULATOR === 'true';
  const apiTarget = isEmulator
    ? 'http://127.0.0.1:5001/team-chiu-os/asia-northeast3'
    : (env.VITE_API_BASE_URL || 'https://asia-northeast3-team-chiu-os.cloudfunctions.net');

  return {
  plugins: [
    react(),
    {
      name: 'protocol-route-styles',
      enforce: 'pre',
      configResolved(config) { outputDir = resolve(config.root, config.build.outDir); },
      transformIndexHtml: {
        order: 'post',
        handler(_html, context) {
          if (!context.bundle) return;
          const routeEntries: Record<string, string[]> = {};
          const collectImports = (fileName: string, files: Set<string>) => {
            if (files.has(fileName)) return;
            const chunk = context.bundle?.[fileName];
            if (chunk?.type !== 'chunk') return;
            files.add(fileName);
            chunk.imports.forEach(dependency => collectImports(dependency, files));
          };
          for (const chunk of Object.values(context.bundle)) {
            if (chunk.type !== 'chunk') continue;
            const id = chunk.facadeModuleId?.replaceAll('\\', '/');
            const route = id?.endsWith('/src/routes/me/flow.tsx') ? '/me/today'
              : id?.endsWith('/src/features/checkin/CheckinWizard.tsx') ? '/me/checkin' : undefined;
            if (!route) continue;
            const files = new Set<string>();
            collectImports(chunk.fileName, files);
            routeEntries[route] = [...files];
          }
          return [{
            tag: 'script',
            injectTo: 'head-prepend',
            children: `for (const routeModule of ${JSON.stringify(routeEntries)}[location.pathname] ?? []) {
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.crossOrigin = '';
  link.href = '/' + routeModule;
  document.head.append(link);
}`,
          }, {
            tag: 'script',
            injectTo: 'body',
            children: `if (location.pathname === '/me/today') {
  let lang = 'ko';
  try {
    if (JSON.parse(localStorage.getItem('actorology-settings'))?.state?.lang === 'en') lang = 'en';
  } catch {}
  const copy = ${JSON.stringify(todayCopy)}[lang];
  const shell = document.getElementById('today-boot-shell').content.cloneNode(true);
  shell.querySelector('main').lang = lang;
  shell.querySelector('h1').textContent = copy.title;
  shell.querySelector('.actor-vitality-intro').textContent = copy.intro;
  shell.querySelector('[role="status"]').textContent = copy.verifying;
  document.getElementById('root').append(shell);
}`,
          }];
        },
      },
      transform(source, id) {
        if (!/\/src\/styles\/protocol\.css(?:\?extended)?$/.test(id)) return;
        const marker = '/* Styles loaded by extended routes */';
        const boundary = source.indexOf(marker);
        if (boundary < 0) throw new Error('Missing Protocol stylesheet route boundary');
        return id.endsWith('?extended') ? source.slice(boundary + marker.length) : source.slice(0, boundary);
      },
    },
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
        manifestTransforms: [async entries => {
          const manifest: Manifest = JSON.parse(await readFile(resolve(outputDir, '.vite/manifest.json'), 'utf8'));
          const required = new Set<string>();
          const collect = (key: string) => {
            const chunk = manifest[key];
            if (!chunk) throw new Error(`Missing offline shell entry: ${key}`);
            if (required.has(chunk.file)) return;
            required.add(chunk.file);
            chunk.css?.forEach(file => required.add(file));
            chunk.imports?.forEach(collect);
          };
          collect('index.html');
          collect('src/routes/me/flow.tsx');
          collect('src/features/checkin/CheckinWizard.tsx');
          for (const name of ['useMorningDraftStore', 'encryptedMorningDraft']) {
            const draftModule = Object.keys(manifest).find(key => manifest[key].name === name);
            if (!draftModule) throw new Error(`Missing offline draft chunk: ${name}`);
            collect(draftModule);
          }
          const registration = Object.keys(manifest).find(key => key.includes('/workbox-window.prod.'));
          if (registration) collect(registration);
          return { manifest: entries.filter(entry => !/^assets\/.*\.(?:js|css)$/.test(entry.url) || required.has(entry.url)), warnings: [] };
        }],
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
    manifest: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{
            name: 'actor-icons',
            test: /[\\/]lucide-react[\\/]dist[\\/]esm[\\/]icons[\\/](?:refresh-cw|activity|check|chevron-right|clock|sparkles)\.m?js$/,
          }],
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
