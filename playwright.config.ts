import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

// 서비스 워커와 오프라인까지 보려고 개발 서버가 아니라 빌드 결과로 확인한다.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    trace: 'retain-on-failure',
    // 서비스 워커가 있으면 page.route로 환율 요청을 가로챌 수 없다. 오프라인 테스트만 켠다.
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    // 실제로 쓰는 아이폰의 사파리와 같은 엔진
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command: `pnpm exec vite build && pnpm exec vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // .env.local의 서버 키가 들어가 실제 서버에 익명 사용자를 만들지 않게 비운다.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
})
