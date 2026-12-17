import { expect, test } from '@playwright/test'
import { playerTab } from './support/shell'

const BRASILEIRAO_2025 = 'competicao=325&temporada=72034&contexto=Clube'

test.describe('comparacao', () => {
  test('escolhe o segundo jogador pela busca e ve os dois lado a lado', async ({ page }) => {
    await page.goto('/jogadores/1001')
    await expect(page.getByRole('heading', { level: 1, name: 'Rafael Montes' })).toBeVisible()
    await playerTab(page, 'Comparação').click()

    const field = page.getByRole('searchbox', { name: 'Nome do jogador' })
    await field.fill('diego')
    await field.press('Enter')
    await page.getByRole('list', { name: 'Resultados' }).getByRole('link', { name: /Diego Albuquerque/ }).click()

    await expect(page).toHaveURL(/com=1006/)
    const headers = page.getByRole('table').getByRole('columnheader')
    await expect(headers.nth(1)).toContainText('Rafael Montes')
    await expect(headers.nth(2)).toContainText('Diego Albuquerque')
  })

  test('mostra o motivo quando a comparacao e recusada', async ({ page }) => {
    await page.goto(`/jogadores/1001/comparacao?${BRASILEIRAO_2025}&com=1003`)

    await expect(
      page.getByText('Lucas Prado não tem minutos suficientes nesta competição e temporada (mínimo 450 min).'),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Escolher outro jogador' })).toBeVisible()
  })
})
