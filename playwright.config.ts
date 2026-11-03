import { defineConfig } from '@playwright/test'

const PORT = Number(process.env.E2E_PORT ?? 3055)

export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/.results',
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // Never adopt a server that might belong to another tool.
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
