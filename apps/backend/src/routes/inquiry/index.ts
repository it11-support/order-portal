import {
  createInquiry,
  getInquiries,
  getInquiryById,
  respondInquiry,
  closeInquiry,
  cancelInquiry,
  getInquiryMessages,
  addInquiryMessage,
} from '@controllers'

import {
  requireAuth,
  requireSalesAdmin,
} from '@auth'

import { Router } from 'express'

const router = Router()

router.get('/', requireAuth, getInquiries)
router.post('/', requireAuth, createInquiry)

router.get('/:id/messages', requireAuth, getInquiryMessages)

router.post('/:id/messages', requireAuth, addInquiryMessage)

router.get('/:id', requireAuth, getInquiryById)

router.patch('/:id/respond', requireAuth, requireSalesAdmin, respondInquiry)

router.patch('/:id/close', requireAuth, closeInquiry)

router.patch('/:id/cancel', requireAuth, cancelInquiry)

export default router