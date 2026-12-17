import { expect, test } from '@playwright/test'
import { apiRequests } from './support/shell'

test.describe('fonte fora', () => {
  test('a busca com a fonte fora oferece Tentar de novo, que busca outra vez', async ({ page }) => {
    const calls = apiRequests(page)
    await page.goto('/busca?termo=erro')

    await expect(page.getByText('Não foi possível buscar agora.')).toBeVisible()
    const searches = () => calls.filter((call) => call === 'GET /api/Players/search').length
    const before = searches()
    await page.getByRole('button', { name: 'Tentar de novo' }).click()

    await expect.poll(searches).toBeGreaterThan(before)
    await expect(page.getByText('Não foi possível buscar agora.')).toBeVisible()
  })
})
