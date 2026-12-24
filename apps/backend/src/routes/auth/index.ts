import { requireAuth } from '@/auth'
import { passwordLimiter } from '@/utils/limiter'
import { changePassword, getLoginHistory, getSessions, login, logout, logoutAll, revokeSession } from '@controllers'
import { Router } from 'express'
const router = Router()

router.post('/login', login)
router.post(
  '/change-password',
  requireAuth,
  passwordLimiter,
  changePassword,
)

router.get('/sessions', requireAuth, getSessions)

router.get('/login-history', requireAuth, getLoginHistory)

router.delete('/sessions/:id', requireAuth, revokeSession)

router.post('/logout', requireAuth, logout)

router.post('/logout-all', requireAuth, logoutAll)
export default router
