import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // La clé Google Maps est publique par nature (elle part dans le navigateur) : on accepte aussi
  // le nom GOOGLE_MAPS_KEY, celui posé dans Vercel. Rien d'autre que VITE_* et GOOGLE_MAPS_* n'entre dans l'app.
  envPrefix: ['VITE_', 'GOOGLE_MAPS_'],
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['ds/mangemerde/**/*'],
      manifest: {
        name: 'MangeMerde',
        short_name: 'MangeMerde',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f5f0e2',
        theme_color: '#f5f0e2',
        icons: [
          { src: '/icones/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icones/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,otf,png,woff2}'],
        navigateFallback: '/index.html',
        // La page de présentation est publique et à part : le service worker de l'app ne la remplace pas.
        navigateFallbackDenylist: [/^\/presentation/]
      }
    })
  ],
  // presentation.html (page de présentation de la bêta) n'est pas publiée pour l'instant :
  // visible seulement avec `npm run dev`, à l'adresse /presentation.html.
  // Pour la mettre en ligne : build.rollupOptions.input = { app: 'index.html', presentation: 'presentation.html' }
  // et la réécriture /presentation dans vercel.json.
  test: { environment: 'node' }
});
