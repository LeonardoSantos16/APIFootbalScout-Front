import { expect, type Page } from '@playwright/test'

export const topBar = (page: Page) => page.getByRole('banner')

const isPhone = (page: Page) => (page.viewportSize()?.width ?? Infinity) < 720

export const openMenu = async (page: Page) => {
  await topBar(page).getByRole('button', { name: 'Menu' }).click()
  return page.getByRole('dialog', { name: 'Menu' })
}

export const signOut = async (page: Page) => {
  if (isPhone(page)) {
    const menu = await openMenu(page)
    await menu.getByRole('button', { name: 'Sair' }).click()
  } else {
    await topBar(page).getByRole('button', { name: 'Sair' }).click()
  }
  await page.waitForURL(/\/entrar/)
}

export const searchFromTopBar = async (page: Page, term: string) => {
  const phone = isPhone(page)
  if (phone) {
    await topBar(page).getByRole('link', { name: 'Buscar' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Buscar jogador' })).toBeVisible()
  }
  const field = phone
    ? page.getByRole('main').getByRole('searchbox', { name: 'Nome do jogador' })
    : topBar(page).getByRole('searchbox', { name: 'Buscar jogador' })
  if (phone) await expect(field).toBeFocused()
  await field.fill(term)
  await expect(field).toHaveValue(term)
  await field.press('Enter')
  await page.waitForURL(/\/busca\?termo=/)
}

export const apiRequests = (page: Page) => {
  const calls: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/api/')) calls.push(`${request.method()} ${pathname}`)
  })
  return calls
}

export const playerTab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Abas do jogador' }).getByRole('link', { name, exact: true })
