import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const appEnv = process.env.APP_ENV
const appBasePath = process.env.VITE_BASE_PATH || ({
  test: '/sigem-test/',
  prod: '/sigem/',
}[appEnv] || '/')
const appPath = appBasePath.replace(/\/+$/, '')
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const routePattern = (route: string) => new RegExp(`^${escapeRegex(`${appPath}/${route}`)}`)
const apiDataPattern = new RegExp(
  `^${escapeRegex(`${appPath}/api`)}/(catalogs|equipment)`,
)

export default defineConfig({
  base: appBasePath,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'SIGEM - Sistema Integral de Gestion de Mantenimiento',
        short_name: 'SIGEM',
        description: 'Gestion de solicitudes, equipos y ordenes de mantenimiento.',
        theme_color: '#0f172a',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: appBasePath,
        scope: appBasePath,
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        navigateFallback: `${appBasePath}index.html`,
        // Swagger y la API no deben resolverse con el index.html de la PWA
        navigateFallbackDenylist: [
          routePattern('api'),
          routePattern('swagger-ui'),
          routePattern('v3/api-docs'),
        ],
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        runtimeCaching: [
          {
            urlPattern: apiDataPattern,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'sigem-catalogs',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|ico|woff2)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'sigem-assets',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})
