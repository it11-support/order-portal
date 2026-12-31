import { normalizeItemCode, round6 } from '@/utils'
import type { RequestSnapshotItem, SnapshotOptions } from './types'

export const buildRequestSnapshot = ({
  products,
  items,
  prices,
}: SnapshotOptions) => {
  const productMap = new Map(
    products.map((product) => [
      normalizeItemCode(product.itemCode),
      product,
    ]),
  )

  const sources = new Set<string>()

  const snapshot: RequestSnapshotItem[] = items.map((item) => {
    const itemCode = normalizeItemCode(item.itemCode)
    const product = productMap.get(itemCode)

    if (!product) {
      throw new Error(`Produk ${itemCode} tidak ditemukan`)
    }

    const price = prices.get(product.itemCode)
    const qty = item.qty ?? 1
    const requestedDiscount = item.discountApplied

    const existingDiscount = price?.discountApplied ?? 0

    const discountOverride =
      requestedDiscount !== undefined &&
        (
          !Number.isFinite(requestedDiscount) ||
          Math.abs(requestedDiscount - existingDiscount) > 0.000001
        )
        ? requestedDiscount
        : undefined
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error(
        `Quantity produk ${itemCode} tidak valid.`,
      )
    }
    if (!price) {
      if (discountOverride !== undefined) {
        throw new Error(
          `Harga produk ${itemCode} tidak tersedia.`,
        )
      }

      return {
        product: {
          ...product,
          vatRate:
            product.vatRate == null
              ? null
              : Number(product.vatRate),
          finalPrice: null,
        },
        qty,
      }
    }

    sources.add(price.source)

    let netPrice = price.price
    let finalPrice = price.finalPrice ?? null
    let discountApplied = price.discountApplied ?? null

    const vatRate = price.vatRate ?? null
    const vatGroup = price.vatGroup ?? null
    const currency = price.currency ?? null

    const isRupiah = ['IDR', 'RP'].includes(
      currency?.toUpperCase() ?? '',
    )

    if (discountOverride !== undefined) {
      const existingDiscount = price.discountApplied ?? 0

      if (
        !Number.isFinite(discountOverride) ||
        discountOverride > 100
      ) {
        throw new Error(
          `Diskon produk ${itemCode} tidak valid.`,
        )
      }

      if (
        !Number.isFinite(existingDiscount) ||
        existingDiscount >= 100
      ) {
        throw new Error(
          `Diskon existing ${itemCode} tidak valid.`,
        )
      }

      const basePrice =
        price.basePrice ??
        price.price / (1 - existingDiscount / 100)

      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        throw new Error(
          `Harga dasar ${itemCode} tidak valid.`,
        )
      }

      if (
        vatRate === null ||
        !Number.isFinite(vatRate) ||
        vatRate < 0
      ) {
        throw new Error(
          `Tarif PPN produk ${itemCode} tidak tersedia.`,
        )
      }

      netPrice = round6(
        basePrice * (1 - discountOverride / 100),
      )

      const grossPrice =
        netPrice * (1 + vatRate / 100)

      finalPrice = isRupiah
        ? Math.round(grossPrice)
        : round6(grossPrice)

      discountApplied = discountOverride
    }

    if (
      !Number.isFinite(netPrice) ||
      netPrice < 0 ||
      finalPrice === null ||
      !Number.isFinite(finalPrice) ||
      finalPrice < 0
    ) {
      throw new Error(
        `Harga final produk ${itemCode} tidak valid.`,
      )
    }

    const lineTotal = isRupiah
      ? Math.round(qty * finalPrice)
      : round6(qty * finalPrice)

    return {
      product: {
        ...product,

        price: netPrice,
        finalPrice,

        currency,
        priceSource: price.source,

        vatGroup,
        vatRate,

        discountApplied,
        discountSource: price.discountSource ?? null,
      },

      qty,

      price: netPrice,
      finalPrice,

      currency,
      priceSource: price.source,

      vatGroup,
      vatRate,

      discountApplied,
      discountSource: price.discountSource ?? null,

      ...(discountOverride !== undefined
        ? { discountOverride }
        : {}),

      lineTotal,
    }
  })

  const priceBasis =
    sources.size === 1
      ? [...sources][0]
      : sources.size > 1
        ? 'mixed'
        : null

  return { snapshot, priceBasis }
}