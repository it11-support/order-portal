import {
  getCustomers,
  enableCustomerLogin,
  disableCustomerLogin,
  resetCustomerPassword,
  getCustomerStats,
} from '@controllers'
import { requireAuth, requireSalesAdmin } from '@auth'
import { Router } from 'express'

const router = Router()

router.get('/', requireAuth, getCustomers)
router.get('/stats', requireAuth, getCustomerStats)
router.post('/:id/login', requireAuth, requireSalesAdmin, enableCustomerLogin)
router.delete('/:id/login', requireAuth, requireSalesAdmin, disableCustomerLogin)
router.post('/:id/login/reset', requireAuth, requireSalesAdmin, resetCustomerPassword)

export default router
