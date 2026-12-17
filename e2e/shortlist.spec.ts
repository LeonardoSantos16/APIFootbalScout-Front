import { expect, test, type Page } from '@playwright/test'
import { searchFromTopBar } from './support/shell'

const NAME = 'Volantes 2027'

const addFromProfile = async (page: Page, term: string, player: string) => {
  await searchFromTopBar(page, term)
  await page.getByRole('list', { name: 'Resultados' }).getByRole('link', { name: new RegExp(player) }).click()
  await expect(page.getByRole('heading', { level: 1, name: player })).toBeVisible()
  await page.getByRole('button', { name: 'Adicionar à shortlist' }).click()
  const dialog = page.getByRole('dialog', { name: 'Adicionar à shortlist' })
  const select = dialog.getByRole('combobox', { name: 'Shortlist' })
  await select.selectOption({ label: (await select.getByRole('option', { name: new RegExp(`^${NAME} — `) }).textContent()) ?? '' })
  await dialog.getByRole('button', { name: 'Adicionar' }).click()
  await expect(dialog.getByText(new RegExp(`^Adicionado a ${NAME}`))).toBeVisible()
  return dialog
}

test.describe('shortlist', () => {
  test('cria, adiciona pelo perfil, reprioriza pelo teclado e remove @mobile', async ({ page }) => {
    await page.goto('/shortlists')
    await page.getByRole('textbox', { name: 'Nome da shortlist' }).fill(NAME)
    await page.getByRole('button', { name: 'Criar shortlist' }).click()
    await expect(page.getByRole('heading', { level: 1, name: NAME })).toBeVisible()

    const first = await addFromProfile(page, 'rafael', 'Rafael Montes')
    await page.keyboard.press('Escape')
    await expect(first).toBeHidden()
    const dialog = await addFromProfile(page, 'diego', 'Diego Albuquerque')
    await dialog.getByRole('link', { name: 'Ver shortlist' }).click()

    const targets = page.getByRole('list', { name: 'Alvos em ordem de prioridade' }).getByRole('listitem')
    await expect(targets).toHaveCount(2)
    await expect(targets.nth(0)).toContainText('Rafael Montes')

    await page.getByRole('button', { name: 'Subir Diego Albuquerque' }).focus()
    await page.keyboard.press('Enter')
    await expect(targets.nth(0)).toContainText('Diego Albuquerque')

    await page.getByRole('button', { name: 'Remover Rafael Montes' }).click()
    await expect(targets).toHaveCount(1)
    await expect(targets.nth(0)).toContainText('Diego Albuquerque')
  })
})
