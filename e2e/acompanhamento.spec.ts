import { expect, test } from '@playwright/test'
import { playerTab } from './support/shell'

test.describe('acompanhamento', () => {
  test('acompanhar abre o painel com a linha de base e as tres afericoes', async ({ page }) => {
    await page.goto('/jogadores/1008')
    await playerTab(page, 'Acompanhamento').click()
    await expect(page.getByText('Você não acompanha este jogador.')).toBeVisible()

    await page.getByRole('button', { name: 'Acompanhar' }).click()

    await expect(page.getByText('Linha de base medida hoje')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Acompanhar' })).toBeHidden()
    for (const title of ['Valor de mercado', 'Clube', 'Minutagem']) {
      await expect(page.getByRole('heading', { name: title })).toBeVisible()
    }
  })
})
