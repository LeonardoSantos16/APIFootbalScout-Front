import { chromium, type FullConfig } from '@playwright/test'

const PAGES = [
  '/',
  '/busca?termo=rafael',
  '/jogadores/1001',
  '/jogadores/1001/metricas',
  '/jogadores/1001/comparacao',
  '/jogadores/1001/acompanhamento',
  '/jogadores/1001/relatorios',
  '/jogadores/1003/relatorios/novo',
  '/shortlists',
  '/conta',
  '/xyz',
]

export default async function warmup(config: FullConfig) {
  const { baseURL } = config.projects[0].use
  const browser = await chromium.launch()
  const page = await browser.newPage({ baseURL })
  for (const path of PAGES) {
    await page.goto(path)
    await page.getByRole('main').getByRole('heading', { level: 1 }).first().waitFor({ timeout: 60_000 })
  }
  await page.goto('/entrar')
  await page.evaluate(() => localStorage.removeItem('scout.session'))
  await page.goto('/entrar')
  await page.getByRole('heading', { level: 1, name: 'Entrar' }).waitFor({ timeout: 60_000 })
  await browser.close()
}
