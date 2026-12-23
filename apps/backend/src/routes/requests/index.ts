import { Router } from 'express'
import { requireAuth, requireAuthOrIntegration } from '@auth'
import {
  listRequests,
  createRequest,
  getRequest,
  updateRequest,
  linkRequestToSap,
} from '@/controllers/requests'

const router = Router()

router.get('/', requireAuth, listRequests)

router.get('/:id', requireAuth, getRequest)

router.post(
  '/',
  requireAuthOrIntegration('order:create'),
  createRequest,
)

router.patch('/:id', requireAuth, updateRequest)

router.post('/:id/sap-link', requireAuth, linkRequestToSap)

export default router