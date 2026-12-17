import { expect, test } from '@playwright/test'
import { playerTab, searchFromTopBar } from './support/shell'

const LINES = [
  'Gols, por 90',
  'Assistências, por 90',
  'Passes decisivos, por 90',
  'Desarmes, por 90',
  'Interceptações, por 90',
  'Nota, média',
  'Precisão de passe',
]

test.describe('busca e metricas', () => {
  test('da busca as metricas, com o recorte na URL sobrevivendo ao recarregar @mobile', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana.' })).toBeVisible()

    await searchFromTopBar(page, 'rafael')
    await page.getByRole('list', { name: 'Resultados' }).getByRole('link', { name: /Rafael Montes/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Rafael Montes' })).toBeVisible()
    await playerTab(page, 'Métricas').click()

    const slice = page.getByRole('combobox', { name: 'Competição e temporada' })
    await expect(page.getByText('0,35')).toBeVisible()
    await slice.selectOption({ label: 'Seleção · Eliminatórias Sul-Americanas · 2025' })
    await expect(page).toHaveURL(/competicao=295.*contexto=Selecao/)

    await page.reload()

    await expect(slice.locator('option:checked')).toHaveText('Seleção · Eliminatórias Sul-Americanas · 2025')
    for (const line of LINES) {
      await expect(page.getByText(line, { exact: true })).toBeVisible()
    }
  })
})
