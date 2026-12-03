import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'

const clientDirectory = path.dirname(fileURLToPath(import.meta.url))
const repositoryDirectory = path.resolve(clientDirectory, '..')
const serverDirectory = path.join(repositoryDirectory, 'server')
const databaseUrl = process.env.E2E_DATABASE_URL || 'mongodb://127.0.0.1:27017/careerconnect_e2e_test'
const baseURL = process.env.E2E_BASE_URL || 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome']
  },
  webServer: [
    {
      command: 'npm run e2e:seed && npm start',
      cwd: serverDirectory,
      url: 'http://127.0.0.1:5000/api/health',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ...process.env,
        DATABASE_URL: databaseUrl,
        E2E_DATABASE_URL: databaseUrl,
        JWT_SECRET: process.env.JWT_SECRET || 'e2e_test_secret',
        NODE_ENV: 'development',
        PORT: '5000'
      }
    },
    {
      command: 'npm run dev -- --host 127.0.0.1',
      cwd: clientDirectory,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: process.env
    }
  ]
})
