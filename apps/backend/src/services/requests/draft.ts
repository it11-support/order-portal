import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import type { Actor } from './access'
import { isRecord, normalizeItemCode, prisma, round6, toJsonValue, unique } from '@/utils'

import { priceableCustomer } from '@/services/pricing/customer'
import { comparePriceIncreases } from '@/services/pricing/order-check'
import { resolveEffectivePrices } from '@/services/pricing/resolver'
import type { EffectivePrice } from '@/services/pricing/types'

import { Prisma, type PortalRequest, type Product } from '@/generated/prisma/client'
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
import { hasDuplicateItemCodes, parseQuantity } from './item-validations'
import { parseItemCode } from '@/utils'

const fail = (res: Response, status: number, message: string): false => {
  res.status(status).json({ message })
  return false
}

const parsePrice = (value: unknown): number | null => {
  if (value === null || value === undefined) return null

  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

const isValidDiscount = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value <= 100

const canOverrideDiscount = (actor: Actor): boolean =>
  actor.role === 'admin' ||
  actor.role === 'sales_admin'

const parsePreviousItems = (value: unknown): PreviousDraftItem[] => {
  if (!Array.isArray(value)) return []

  return value.flatMap((item): PreviousDraftItem[] => {
    if (!isRecord(item)) return []

    const product = isRecord(item.product)
      ? item.product
      : null

    const itemCode = parseItemCode(
      product?.itemCode ?? item.itemCode,
    )

    if (!itemCode) return []

    const rawVatRate = item.vatRate ?? product?.vatRate

    return [
      {
        itemCode: normalizeItemCode(itemCode),

        price: parsePrice(item.price),

        finalPrice: parsePrice(
          item.finalPrice ?? product?.finalPrice,
        ),

        vatRate:
          rawVatRate == null
            ? null
            : parsePrice(Number(rawVatRate)),

        currency:
          typeof item.currency === 'string'
            ? item.currency
            : null,

        priceSource:
          typeof item.priceSource === 'string'
            ? item.priceSource
            : null,

        discountApplied:
          typeof item.discountApplied === 'number' &&
            Number.isFinite(item.discountApplied)
            ? item.discountApplied
            : null,

        discountSource:
          typeof item.discountSource === 'string'
            ? item.discountSource
            : null,

        discountOverride: isValidDiscount(item.discountOverride)
          ? item.discountOverride
          : null,
      },
    ]
  })
}

const normalizeDraftItems = (
  value: unknown,
  source: 'payload' | 'snapshot' = 'payload',
): NormalizedItem[] | null => {
  if (!Array.isArray(value) || !value.length) {
    return null
  }

  const result: NormalizedItem[] = []

  for (const item of value) {
    if (!isRecord(item)) return null

    const product = isRecord(item.product)
      ? item.product
      : null

    const rawItemCode =
      source === 'snapshot'
        ? product?.itemCode ?? item.itemCode
        : item.itemCode

    const itemCode = parseItemCode(rawItemCode)

    const qty = parseQuantity(item.qty)

    if (!itemCode || qty === null) return null

    const rawPrice = item.price ?? item.acceptedPrice
    const price = parsePrice(rawPrice)

    if (rawPrice != null && price === null) {
      return null
    }

    const discountApplied =
      source === 'payload'
        ? item.discountApplied
        : item.discountOverride ?? undefined

    if (
      discountApplied !== undefined &&
      !isValidDiscount(discountApplied)
    ) {
      return null
    }

    result.push({
      itemCode: normalizeItemCode(itemCode),
      qty,
      price,
      ...(discountApplied !== undefined
        ? { discountApplied }
        : {}),
    })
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

const findActiveProducts = async (items: NormalizedItem[]) => {
  const itemCodes = items.map((item) => item.itemCode)
  const products = await prisma.product.findMany({
    where: {
      itemCode: { in: itemCodes },
      isActive: true,
    },
  })

  const productMap = new Map(
    products.map((product) => [normalizeItemCode(product.itemCode), product]),
  )

  const missingItemCodes = itemCodes.filter((code) => !productMap.has(code))

  return { products, productMap, missingItemCodes }
}

// Preserve original reference prices when editing a draft.
export const prepareDraftItems = async (
  row: PortalRequest,
  items: DraftItemInput[] | undefined,
  data: PortalRequestUpdateInput,
  res: Response,
  actor: Actor,
): Promise<DraftItemsResult> => {
  if (items === undefined) {
    return { ok: true, items: null }
  }

  const normalized = normalizeDraftItems(items)
  if (!normalized) {
    fail(res, 400, 'Item draft tidak valid.')
    return { ok: false }
  }

  if (
    !canOverrideDiscount(actor) &&
    normalized.some(
      (item) => item.discountApplied !== undefined,
    )
  ) {
    fail(
      res,
      403,
      'Anda tidak memiliki izin untuk mengubah diskon.',
    )

    return { ok: false }
  }

  if (hasDuplicateItemCodes(normalized)) {
    fail(res, 400, 'Produk duplikat.')
    return { ok: false }
  }

  const { products, productMap, missingItemCodes } = await findActiveProducts(normalized)

  if (missingItemCodes.length > 0) {
    fail(res, 400, `Produk tidak ditemukan atau tidak aktif: ${missingItemCodes.join(', ')}`)
    return { ok: false }
  }

  const previousItems = parsePreviousItems(row.items)

  if (
    !canOverrideDiscount(actor) &&
    previousItems.some((item) => item.discountOverride != null)
  ) {
    fail(res, 403, 'Draft dengan override diskon hanya dapat diedit oleh sales.')
    return { ok: false }
  }

  const oldByCode = new Map(
    previousItems.map((item) => [item.itemCode, item]),
  )
  const currentPrices = await refreshPrices(
    row.customerId,
    products,
  )
  if (canOverrideDiscount(actor)) {
    try {
      const { snapshot } = buildRequestSnapshot({
        products,
        items: normalized,
        prices: currentPrices,
      })

      const nextItems: DraftItemSnapshot[] = snapshot.map((item) => ({
        ...item,
        product: {
          ...item.product,
          vatRate:
            item.product.vatRate == null
              ? null
              : new Prisma.Decimal(item.product.vatRate),
        },
      }))

      data.items = toJsonValue(snapshot)

      return {
        ok: true,
        items: nextItems,
      }
    } catch (error) {
      fail(
        res,
        400,
        error instanceof Error
          ? error.message
          : 'Pricing draft tidak valid.',
      )

      return { ok: false }
    }
  }

  const nextItems: DraftItemSnapshot[] = normalized.map((item) => {
    const product = productMap.get(item.itemCode)!

    const previous = oldByCode.get(item.itemCode)
    const current = currentPrices.get(product.itemCode)

    const hasPreviousPrice = previous?.price != null

    const price = previous?.price ?? current?.price ?? null

    const currency =
      previous?.currency ?? current?.currency ?? null

    const priceSource =
      previous?.priceSource ?? current?.source ?? null

    const vatRate =
      previous?.vatRate ??
      current?.vatRate ??
      (product.vatRate != null
        ? Number(product.vatRate)
        : null)

    const discountApplied = hasPreviousPrice
      ? previous.discountApplied ?? null
      : current?.discountApplied ?? null

    const discountSource = hasPreviousPrice
      ? previous.discountSource ?? null
      : current?.discountSource ?? null

    const isRupiah = ['IDR', 'RP'].includes(
      currency?.toUpperCase() ?? '',
    )

    const roundPrice = (value: number) =>
      isRupiah ? Math.round(value) : round6(value)

    // Pertahankan harga final sebelumnya.
    const finalPrice = hasPreviousPrice
      ? previous?.finalPrice ??
      (price != null && vatRate != null
        ? roundPrice(price * (1 + vatRate / 100))
        : null)
      : current?.finalPrice ??
      (price != null && vatRate != null
        ? roundPrice(price * (1 + vatRate / 100))
        : null)

    const lineTotal =
      finalPrice != null
        ? roundPrice(item.qty * finalPrice)
        : null

    return {
      product: {
        ...product,
        vatRate:
          vatRate != null
            ? new Prisma.Decimal(vatRate)
            : null,
      },

      qty: item.qty,

      ...(price != null
        ? {
          price,
          finalPrice,
          vatRate,
          currency,
          priceSource,
          discountApplied,
          discountSource,
          lineTotal,
        }
        : {}),
    }
  })

  data.items = toJsonValue(nextItems)

  return { ok: true, items: nextItems }

  data.items = toJsonValue(nextItems)

  return { ok: true, items: nextItems }
}


// Revalidate all products and prices before submission.
export const prepareDraftSubmission = async (
  _req: AuthenticatedRequest,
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

  const normalized = normalizeDraftItems(
    nextItems ?? row.items,
    'snapshot',
  )

  if (!normalized) {
    return fail(res, 400, 'Item draft tidak valid.')
  }

  if (
    !canOverrideDiscount(actor) &&
    normalized.some((item) => item.discountApplied !== undefined)
  ) {
    return fail(res, 403, 'Anda tidak memiliki izin untuk menggunakan override diskon.')
  }

  if (hasDuplicateItemCodes(normalized)) {
    return fail(res, 400, 'Produk duplikat.')
  }

  const { products, missingItemCodes } = await findActiveProducts(normalized)

  if (missingItemCodes.length > 0) {
    return fail(res, 400, `Produk tidak ditemukan atau tidak aktif: ${missingItemCodes.join(', ')}`)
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

  try {
    const { snapshot, priceBasis } = buildRequestSnapshot({
      products,
      items: normalized,
      prices
    })

    data.items = toJsonValue(snapshot)
    data.priceBasis = priceBasis

    return true
  } catch (error) {
    return fail(
      res,
      400,
      error instanceof Error ? error.message : 'Pricing order tidak valid.',
    )
  }
}
