import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      // 등록은 features/pwa에서 한다.
      injectRegister: false,
      manifest: {
        id: '/',
        name: '가계log',
        short_name: '가계log',
        description: '덜 입력하고 더 보이는 가계부',
        lang: 'ko',
        start_url: '/',
        display: 'standalone',
        theme_color: '#F6D27A',
        background_color: '#f3f4f8',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // 폰트까지 모두 받아 둬서 처음 나오는 글자도 오프라인에서 같은 모양으로 보인다.
        globPatterns: ['**/*.{html,js,css,woff2}', 'icons/icon.svg'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    // 대비 테스트가 토큰 값을 읽을 수 있게 한다(기본은 CSS를 비운다).
    css: { include: /tokens\.css/ },
    setupFiles: './src/test/setup.ts',
    // 내 컴퓨터의 .env.local에 서버 키가 있어도 테스트는 실제 서버에 닿지 않게 비운다.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
})
