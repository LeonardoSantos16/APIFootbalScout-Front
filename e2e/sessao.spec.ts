import { expect, test } from '@playwright/test'
import { signOut, topBar } from './support/shell'

test.describe('sessao', () => {
  test('depois de sair, entrar leva de volta a rota protegida', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana.' })).toBeVisible()
    await signOut(page)

    await page.goto('/shortlists')
    await expect(page).toHaveURL(/\/entrar\?redirecionar=/)
    await page.getByLabel('E-mail').fill('ana.ribeiro@exemplo.com')
    await page.getByLabel('Senha', { exact: true }).fill('senhaboa123')
    await page.getByRole('button', { name: 'Entrar' }).click()

    await expect(page).toHaveURL('/shortlists')
    await expect(page.getByRole('heading', { level: 1, name: 'Shortlists' })).toBeVisible()
    await expect(topBar(page).getByRole('link', { name: 'Ana Ribeiro' })).toBeVisible()
  })

  test('criar conta entra com o nome novo no topo', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana.' })).toBeVisible()
    await signOut(page)

    await page.getByRole('link', { name: 'Criar conta' }).click()
    await page.getByLabel('Nome').fill('Bruno Teixeira')
    await page.getByLabel('E-mail').fill('bruno.teixeira@exemplo.com')
    await page.getByLabel('Senha', { exact: true }).fill('outrasenha123')
    await page.getByRole('button', { name: 'Criar conta' }).click()

    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Bruno.' })).toBeVisible()
    await expect(topBar(page).getByRole('link', { name: 'Bruno Teixeira' })).toBeVisible()
  })
})
