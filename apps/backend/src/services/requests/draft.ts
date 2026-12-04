import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import type { Actor } from './access'
import { isRecord, prisma, round6, toJsonValue, unique } from '@/utils'
import { customerPurchasedProductFilter } from '@/services/customer-catalog'

import { priceableCustomer } from '@/services/pricing/customer'
import { comparePriceIncreases } from '@/services/pricing/order-check'
import { resolveEffectivePrices } from '@/services/pricing/resolver'
import type { EffectivePrice } from '@/services/pricing/types'

import type { PortalRequest, Product } from '@/generated/prisma/client'
import type { PortalRequestUpdateInput } from '@/generated/prisma/models'

import type {
  DraftItemInput,
  DraftItemSnapshot,
  DraftItemsResult,
  NormalizedItem,
  PreviousDraftItem,
} from './types'

import { getRequestPrices } from './request-pricing'
import { buildRequestSnapshot } from './request-snapshot'
import { observeCachedCustomerPrices } from '@/services/cache/price-refresh'
import { hasDuplicateProductIds, parseProductId, parseQuantity } from './item-validations'

const fail = (res: Response, status: number, message: string): false => {
  res.status(status).json({ message })
  return false
}


const parsePrice = (value: unknown): number | null => {
  if (value === null || value === undefined) return null

  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

const parsePreviousItems = (value: unknown): PreviousDraftItem[] => {
  if (!Array.isArray(value)) return []

  return value.flatMap((item): PreviousDraftItem[] => {
    if (!isRecord(item)) return []

    const product = isRecord(item.product) ? item.product : null

    const id = parseProductId(product?.id ?? item.productId)
    if (!id) return []

    return [
      {
        productId: id,
        price: parsePrice(item.price),
        currency: typeof item.currency === 'string' ? item.currency : null,
        priceSource: typeof item.priceSource === 'string' ? item.priceSource : null,
        discountApplied:
          typeof item.discountApplied === 'number' &&
            Number.isFinite(item.discountApplied)
            ? item.discountApplied
            : null,
        discountSource:
          typeof item.discountSource === 'string'
            ? item.discountSource
            : null,
      },
    ]
  })
}

const normalizeDraftItems = (value: unknown): NormalizedItem[] | null => {
  if (!Array.isArray(value) || !value.length) {
    return null
  }

  const result: NormalizedItem[] = []

  for (const item of value) {
    if (!isRecord(item)) return null

    const product = isRecord(item.product) ? item.product : null

    const productId = parseProductId(product?.id ?? item.productId)
    const qty = parseQuantity(item.qty)

    if (!productId || qty === null) return null

    const rawPrice = item.price ?? item.acceptedPrice
    const price = parsePrice(rawPrice)

    if (rawPrice != null && price === null) {
      return null
    }

    result.push({ productId, qty, price })
  }

  return result
}

const refreshPrices = async (
  customerId: bigint,
  products: Product[],
): Promise<Map<string, EffectivePrice>> => {
  if (!products.length) return new Map()

  const customer = await priceableCustomer(customerId)

  if (!customer) return new Map()

  const itemCodes = unique(
    products.map((product) => product.itemCode),
  )

  await observeCachedCustomerPrices(customer, itemCodes)

  return resolveEffectivePrices(customer, itemCodes)
}
// Preserve original reference prices when editing a draft.
export const prepareDraftItems = async (
  row: PortalRequest,
  items: DraftItemInput[] | undefined,
  data: PortalRequestUpdateInput,
  res: Response,
): Promise<DraftItemsResult> => {
  if (items === undefined) {
    return { ok: true, items: null }
  }

  const normalized = normalizeDraftItems(items)

  if (!normalized) {
    fail(res, 400, 'Item draft tidak valid.')
    return { ok: false }
  }

  if (hasDuplicateProductIds(normalized)) {
    fail(res, 400, 'Produk duplikat.')
    return { ok: false }
  }

  const ids = normalized.map((item) => BigInt(item.productId))

  const products = await prisma.product.findMany({
    where: {
      id: { in: ids },
      isActive: true,
    },
  })

  if (products.length !== ids.length) {
    fail(res, 400, 'Produk tidak ditemukan atau tidak aktif.')
    return { ok: false }
  }

  const productMap = new Map(products.map((product) => [String(product.id), product]))

  const previousItems = parsePreviousItems(row.items)

  const oldById = new Map(previousItems.map((item) => [String(item.productId), item]))

  const currentPrices = await refreshPrices(
    row.customerId,
    products,
  )

  const nextItems: DraftItemSnapshot[] = normalized.map((item) => {
    const product = productMap.get(item.productId)!

    const previous = oldById.get(item.productId)
    const current = currentPrices.get(product.itemCode)

    const price = previous?.price ?? current?.price ?? null
    const currency = previous?.currency ?? current?.currency ?? null
    const priceSource = previous?.priceSource ?? current?.source ?? null

    const hasPreviousPrice = previous?.price != null

    const discountApplied = hasPreviousPrice
      ? previous.discountApplied ?? null
      : current?.discountApplied ?? null

    const discountSource = hasPreviousPrice
      ? previous.discountSource ?? null
      : current?.discountSource ?? null

    return {
      product,
      qty: item.qty,
      ...(price !== null
        ? {
          price,
          currency,
          priceSource,
          discountApplied,
          discountSource,
          lineTotal: round6(item.qty * price),
        }
        : {}),
    }
  })

  data.items = toJsonValue(nextItems)

  return { ok: true, items: nextItems }
}

const validateCustomerSubmission = async (
  req: AuthenticatedRequest,
  res: Response,
  items: NormalizedItem[],
): Promise<boolean> => {
  const ids = items.map((item) => BigInt(item.productId))

  const allowed = await customerPurchasedProductFilter(req)

  const allowedProducts = await prisma.product.findMany({
    where: {
      ...allowed,
      id: { in: ids },
    },
    select: { id: true },
  })

  if (allowedProducts.length !== ids.length) {
    return fail(
      res,
      403,
      'Draft berisi produk yang tidak dapat dipesan customer. Hubungi sales.',
    )
  }

  return true
}
// Revalidate all products and prices before submission.
export const prepareDraftSubmission = async (
  req: AuthenticatedRequest,
  res: Response,
  row: PortalRequest,
  actor: Actor,
  effectiveStatus: string,
  nextItems: DraftItemSnapshot[] | null,
  priceAccepted: boolean,
  data: PortalRequestUpdateInput,
): Promise<boolean> => {
  if (row.status !== 'draft' || effectiveStatus !== 'pending') {
    return true
  }

  const normalized = normalizeDraftItems(nextItems ?? row.items)

  if (!normalized) {
    return fail(res, 400, 'Item draft tidak valid.')
  }

  if (hasDuplicateProductIds(normalized)) {
    return fail(res, 400, 'Produk duplikat.')
  }

  const ids = normalized.map((item) => BigInt(item.productId))

  const products = await prisma.product.findMany({
    where: {
      id: { in: ids },
      isActive: true,
    },
  })

  if (products.length !== ids.length) {
    return fail(res, 400, 'Produk tidak aktif.')
  }

  if (actor.role === 'customer') {
    const valid = await validateCustomerSubmission(
      req,
      res,
      normalized,
    )

    if (!valid) return false
  }

  const prices = await getRequestPrices(
    row.customerId,
    products,
  )

  if (actor.role === 'customer') {
    const changes = comparePriceIncreases(
      products,
      normalized,
      prices,
    )

    if (changes.length && !priceAccepted) {
      res.status(409).json({
        code: 'PRICE_INCREASED',
        priceChanges: changes,
        message: 'Harga produk naik.',
      })

      return false
    }
  }

  const { snapshot, priceBasis } = buildRequestSnapshot({
    products,
    items: normalized,
    prices,
    kind: 'order',
  })

  data.items = toJsonValue(snapshot)
  data.priceBasis = priceBasis

  return true
}
