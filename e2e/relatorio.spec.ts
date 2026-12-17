import { expect, test, type Page } from '@playwright/test'
import { playerTab } from './support/shell'

const addPoint = async (page: Page, list: string, index: number, text: string) => {
  const group = page.getByRole('group', { name: list })
  await group.getByRole('button', { name: 'Adicionar ponto' }).click()
  await group.getByLabel(`${list}, ponto ${index}`).fill(text)
}

test.describe('relatorio', () => {
  test('do rascunho a correcao, com a cadeia na linha do tempo', async ({ page }) => {
    await page.goto('/jogadores/1003')
    await playerTab(page, 'Relatórios').click()
    await expect(page.getByText('Nenhum relatório sobre este jogador.')).toBeVisible()

    await page.getByRole('link', { name: 'Escrever relatório' }).click()
    await page.getByLabel('Relato').fill('Jogo contra o líder, marcação alta o tempo todo.')
    await page.getByLabel('Nota').fill('7,5')
    await page.getByText('Monitorar', { exact: true }).click()
    await expect(page.getByRole('radio', { name: 'Monitorar' })).toBeChecked()
    await addPoint(page, 'Pontos positivos', 1, 'Antecipação')
    await addPoint(page, 'Pontos positivos', 2, 'Saída curta')
    await addPoint(page, 'Pontos negativos', 1, 'Jogo aéreo')
    await addPoint(page, 'Pontos negativos', 2, 'Recomposição')
    await page.getByRole('button', { name: 'Salvar rascunho' }).click()
    await expect(page).toHaveURL(/\/relatorios\/[0-9a-f-]{36}$/)

    await page.getByRole('button', { name: 'Finalizar relatório' }).click()
    await page.getByRole('dialog', { name: 'Finalizar relatório?' }).getByRole('button', { name: 'Finalizar relatório' }).click()
    await expect(page.getByText('Vigente')).toBeVisible()

    await page.getByRole('link', { name: 'Criar correção' }).click()
    await expect(page).toHaveURL(/corrige=/)
    await page.getByLabel('Nota').fill('8')
    await page.getByRole('button', { name: 'Salvar rascunho' }).click()
    await expect(page).toHaveURL(/\/relatorios\/[0-9a-f-]{36}$/)

    await playerTab(page, 'Relatórios').click()
    const rows = page.getByRole('list', { name: /^Relatório observado em/ }).getByRole('link')
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText('7,5 de 10 · Monitorar')
    await expect(rows.nth(0)).toContainText('Vigente')
    await expect(rows.nth(1)).toContainText('Correção de')
    await expect(rows.nth(1)).toContainText('Rascunho')
  })
})
