import { expect, test } from '@playwright/test'
import { apiRequests, playerTab, searchFromTopBar } from './support/shell'

const TABS = ['Métricas', 'Comparação', 'Acompanhamento', 'Relatórios', 'Perfil']

test.describe('renovacao', () => {
  test('passa das 20 chamadas do access token sem derrubar a sessao', async ({ page }) => {
    const calls = apiRequests(page)
    const visited: string[] = []
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname)
    })

    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana.' })).toBeVisible()
    for (const [term, name] of [
      ['rafael', 'Rafael Montes'],
      ['caio', 'Caio Ventura'],
      ['lucas', 'Lucas Prado'],
      ['diego', 'Diego Albuquerque'],
      ['tiago', 'Tiago Ferraz'],
    ] as const) {
      await searchFromTopBar(page, term)
      await page.getByRole('list', { name: 'Resultados' }).getByRole('link', { name: new RegExp(name) }).click()
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      for (const tab of TABS) {
        await playerTab(page, tab).click()
        await expect(playerTab(page, tab)).toHaveAttribute('aria-current', 'page')
      }
    }

    await page.getByRole('link', { name: 'Shortlists' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Shortlists' })).toBeVisible()
    expect(calls.filter((call) => !call.startsWith('POST /api/Auth/')).length).toBeGreaterThan(20)
    expect(calls).toContain('POST /api/Auth/refresh')
    expect(visited.some((path) => path.startsWith('/entrar'))).toBe(false)
  })
})
