import type { Response } from 'express'
import type { AuthenticatedRequest } from '@/auth'

import {
  addFavoriteProduct,
  isFavoriteProductAvailable,
  removeFavoriteProduct,
} from '@/services'

const parseProductId = (
  value: unknown,
): bigint | null => {
  if (
    typeof value !== 'string' ||
    !/^[1-9]\d{0,18}$/.test(value)
  ) {
    return null
  }

  const id = BigInt(value)

  return id <= 9223372036854775807n
    ? id
    : null
}

const updateFavorite = async (
  req: AuthenticatedRequest,
  res: Response,
  isFavorite: boolean,
): Promise<void> => {
  const userId = req.user?.id

  if (
    userId == null ||
    req.user?.role.name !== 'customer'
  ) {
    res.status(403).json({
      message: 'Akses tidak diizinkan.',
    })
    return
  }

  const productId = parseProductId(req.params.productId)

  if (productId === null) {
    res.status(400).json({
      message: 'ID produk tidak valid.',
    })
    return
  }

  if (isFavorite) {
    const available =
      await isFavoriteProductAvailable(productId)

    if (!available) {
      res.status(404).json({
        message: 'Produk tidak ditemukan.',
      })
      return
    }

    await addFavoriteProduct(userId, productId)
  } else {
    await removeFavoriteProduct(userId, productId)
  }

  res.setHeader('Cache-Control', 'no-store')

  res.status(200).json({
    data: {
      productId: productId.toString(),
      isFavorite,
    },
  })
}

export const addFavorite = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  await updateFavorite(req, res, true)
}

export const removeFavorite = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  await updateFavorite(req, res, false)
}