import { defineConfig, devices } from '@playwright/test';

/**
 * Testes E2E (Playwright).
 *
 * Projetos:
 *  - demo: front em modo demonstração (mock), igual ao site publicado na Vercel. Não precisa de back-end.
 *  - api:  front ligado à API Spring real (backend/) + PostgreSQL. Só roda com E2E_API=1 e a API no ar:
 *            cd backend && CORS_ORIGINS=http://localhost:3000,http://localhost:3200 \
 *              ADMIN_EMAIL=... ADMIN_PASSWORD=... docker compose up --build -d
 *          e as mesmas credenciais em E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD.
 *
 * Sem prints, vídeos ou trace: só o resultado no terminal.
 */
const COM_API = process.env.E2E_API === '1';

const PORTA_DEMO = 3100;
const PORTA_API = 3200;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    locale: 'pt-BR',
    screenshot: 'off',
    video: 'off',
    trace: 'off',
  },
  projects: [
    {
      name: 'demo',
      testMatch: ['comum/**/*.spec.ts', 'demo/**/*.spec.ts'],
      use: { baseURL: `http://localhost:${PORTA_DEMO}` },
    },
    ...(COM_API
      ? [{
          name: 'api',
          testMatch: ['comum/**/*.spec.ts', 'api/**/*.spec.ts'],
          use: { baseURL: `http://localhost:${PORTA_API}` },
        }]
      : []),
  ],
  webServer: [
    {
      command: 'npm start',
      url: `http://localhost:${PORTA_DEMO}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { PORT: String(PORTA_DEMO), BROWSER: 'none', REACT_APP_USE_MOCK: 'true' },
    },
    ...(COM_API
      ? [{
          command: 'npm start',
          url: `http://localhost:${PORTA_API}`,
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
          env: {
            PORT: String(PORTA_API),
            BROWSER: 'none',
            REACT_APP_USE_MOCK: 'false',
            REACT_APP_API_URL: process.env.E2E_API_URL ?? 'http://localhost:8080',
          },
        }]
      : []),
  ],
});
