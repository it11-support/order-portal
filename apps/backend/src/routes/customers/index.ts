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
router.post('/:cardCode/login', requireAuth, requireSalesAdmin, enableCustomerLogin)
router.delete('/:cardCode/login', requireAuth, requireSalesAdmin, disableCustomerLogin)
router.post('/:cardCode/login/reset', requireAuth, requireSalesAdmin, resetCustomerPassword)

export default router
