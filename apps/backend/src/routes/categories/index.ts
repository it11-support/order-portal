import { Router } from 'express'
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
  getProductsByCategory,
  addFavorite,
  removeFavorite,
} from '@controllers'
import { requireAuth, requireAdmin, requireAuthOrIntegration } from '@auth'

const router = Router()

router.get('/', requireAuth, getCategories)
router.post('/', requireAuth, requireAdmin, createCategory)
router.put('/:id', requireAuth, requireAdmin, updateCategory)
router.delete('/:id', requireAuth, requireAdmin, deleteCategory)
router.put('/reorder/batch', requireAuth, requireAdmin, reorderCategories)
router.get('/products', requireAuthOrIntegration('products:read'), getProductsByCategory)
router.put('/products/:productId/favorite', requireAuth, addFavorite)

router.delete('/products/:productId/favorite', requireAuth, removeFavorite)


export default router
