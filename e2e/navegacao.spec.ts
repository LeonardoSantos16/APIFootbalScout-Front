import { expect, test } from '@playwright/test'
import { openMenu, topBar } from './support/shell'

test.describe('navegacao', () => {
  test('o inicio mostra a saudacao e as shortlists da Ana', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana.' })).toBeVisible()
    for (const name of ['Atacantes', 'Conflito', 'Laterais 2027', 'Meias para janeiro']) {
      await expect(page.getByRole('link', { name })).toBeVisible()
    }
    await expect(page).toHaveTitle('APIFootballScout')
  })

  test('URL sem rota e id invalido caem na pagina nao encontrada', async ({ page }) => {
    for (const url of ['/xyz', '/jogadores/abc']) {
      await page.goto(url)

      await expect(page.getByRole('heading', { level: 1, name: 'Página não encontrada.' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Ir para o início' })).toBeVisible()
      await expect(page).toHaveTitle('Página não encontrada · APIFootballScout')
    }
  })

  test('o menu do celular leva as shortlists e fecha @mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'menu so abaixo de 720px')
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'Olá, Ana.' })).toBeVisible()

    const menu = await openMenu(page)
    await menu.getByRole('link', { name: 'Shortlists' }).click()

    await page.waitForURL('/shortlists')
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
    const reopened = await openMenu(page)
    await expect(reopened.getByRole('link', { name: 'Shortlists' })).toHaveAttribute('aria-current', 'page')
    await page.keyboard.press('Escape')
    await expect(reopened).toBeHidden()
    await expect(topBar(page).getByRole('button', { name: 'Menu' })).toBeFocused()
  })
})
