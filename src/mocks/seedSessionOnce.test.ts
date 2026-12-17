import { describe, expect, it } from 'vitest'
import { clearSession, readSession, saveSession } from '../api/session'
import { seedSession } from './authStore'
import { SCOUT } from './fixtures/session'
import { SEEDED_KEY, seedSessionOnce } from './seedSessionOnce'

describe('seedSessionOnce', () => {
  it('grava a sessao da Ana e a marca no primeiro acesso', () => {
    // Act
    seedSessionOnce()

    // Assert
    expect(readSession()?.email).toBe(SCOUT.email)
    expect(localStorage.getItem(SEEDED_KEY)).not.toBeNull()
  })

  it('mantem a sessao que ja existe', () => {
    // Arrange
    const existing = saveSession(seedSession())

    // Act
    seedSessionOnce()

    // Assert
    expect(readSession()).toEqual(existing)
  })

  it('nao cria a sessao de novo depois do sair', () => {
    // Arrange
    seedSessionOnce()
    clearSession()

    // Act
    seedSessionOnce()

    // Assert
    expect(readSession()).toBeNull()
  })
})
