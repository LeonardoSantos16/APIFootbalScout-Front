import { readSession, saveSession } from '../api/session'
import { seedSession } from './authStore'

export const SEEDED_KEY = 'scout.mock.seeded'

export const seedSessionOnce = (): void => {
  if (localStorage.getItem(SEEDED_KEY) !== null) return
  localStorage.setItem(SEEDED_KEY, 'true')
  if (!readSession()) saveSession(seedSession())
}
