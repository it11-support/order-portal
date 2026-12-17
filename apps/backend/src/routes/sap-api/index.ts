import { Router } from 'express'
import { requireAuth, requireAuthOrIntegration } from '@auth'
import { checkInventoryHelah, checkPrice, checkStock } from '@/controllers/sap-api'

const router = Router()

router.get('/price', requireAuthOrIntegration('sap:price'), checkPrice)

router.get('/stock', requireAuthOrIntegration('sap:stock'), checkStock)

router.get('/inventory', requireAuth, checkInventoryHelah)

export default router