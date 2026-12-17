import { setupWorker } from 'msw/browser'
import { resetAuthStore } from './authStore'
import { handlers } from './handlers'
import { seedSessionOnce } from './seedSessionOnce'

const DEV_ACCESS_TOKEN_USES = 20

resetAuthStore({ accessTokenUses: DEV_ACCESS_TOKEN_USES })
seedSessionOnce()

export const worker = setupWorker(...handlers)
