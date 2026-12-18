import { prisma, normalizeItemCode } from '@/utils'

import type { AuthenticatedRequest } from '@/auth'
import type { CreateRequestInput } from './validation'
import type { actorOf } from '@/services/requests/access'

import type { Product } from '@/generated/prisma/client'
import type { EffectivePrice } from '@/services/pricing/types'

import { comparePriceIncreases } from '@/services/pricing/order-check'
import { getRequestPrices } from '@/services/requests/request-pricing'

type Actor = NonNullable<ReturnType<typeof actorOf>>

const validateRequestPrices = (
  actor: Actor,
  input: CreateRequestInput,
  products: Product[],
  prices: Map<string, EffectivePrice>,
) => {
  if (
    input.status === 'draft' ||
    actor.role !== 'customer'
  ) {
    return { ok: true } as const
  }

  const priceChanges = comparePriceIncreases(
    products,
    input.items,
    prices,
  )

  if (!priceChanges.length || input.priceAccepted) {
    return { ok: true } as const
  }

  return {
    ok: false,
    status: 409,
    error: {
      message:
        'Harga beberapa produk sudah naik sejak terakhir Anda lihat. Konfirmasi harga terbaru untuk melanjutkan pesanan.',
      code: 'PRICE_INCREASED',
      priceChanges,
    },
  } as const
}

export const prepareRequestContext = async (
  _req: AuthenticatedRequest,
  actor: Actor,
  customerId: bigint,
  input: CreateRequestInput,
) => {
  const hasDiscountOverride = input.items.some(
    (item) => item.discountApplied !== undefined,
  )

  const canOverrideDiscount =
    actor.role === 'admin' ||
    actor.role === 'sales_admin'

  if (hasDiscountOverride && !canOverrideDiscount) {
    return {
      ok: false,
      status: 403,
      error: {
        message: 'Anda tidak memiliki izin untuk mengubah diskon.',
      },
    } as const
  }

  const itemCodes = input.items.map(
    (item) => normalizeItemCode(item.itemCode),
  )

  if (new Set(itemCodes).size !== itemCodes.length) {
    return {
      ok: false,
      status: 400,
      error: {
        message: 'Produk duplikat.',
      },
    } as const
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      itemCode: {
        in: itemCodes,
      },
    },
  })

  const productCodes = new Set(
    products.map(
      (product) => normalizeItemCode(product.itemCode),
    ),
  )

  const missingItemCodes = itemCodes.filter(
    (itemCode) => !productCodes.has(itemCode),
  )

  if (missingItemCodes.length > 0) {
    return {
      ok: false,
      status: 400,
      error: {
        message: `Produk tidak ditemukan atau tidak aktif: ${missingItemCodes.join(', ')}`,
      },
    } as const
  }

  const prices = await getRequestPrices(
    customerId,
    products,
  )

  const pricing = validateRequestPrices(
    actor,
    input,
    products,
    prices,
  )

  if (!pricing.ok) return pricing

  return {
    ok: true,
    data: {
      actor,
      customerId,
      input,
      products,
      prices,
    },
  } as const
}