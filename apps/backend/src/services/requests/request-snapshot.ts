import { normalizeItemCode, round6 } from '@/utils'
import type { RequestSnapshotItem, SnapshotOptions } from './types'

export const buildRequestSnapshot = ({
  products,
  items,
  prices,
  kind,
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
    const discountOverride = item.discountApplied

    if (!price) {
      if (discountOverride !== undefined) {
        throw new Error(
          `Harga produk ${product.itemCode} tidak tersedia.`,
        )
      }

      return { product, qty }
    }

    sources.add(price.source)

    let finalPrice = price.price
    let discountApplied = price.discountApplied ?? null

    if (discountOverride !== undefined) {
      const existingDiscount = price.discountApplied ?? 0

      if (
        !Number.isFinite(existingDiscount) ||
        existingDiscount >= 100
      ) {
        throw new Error(
          `Diskon existing ${product.itemCode} tidak valid.`,
        )
      }

      const basePrice =
        price.price / (1 - existingDiscount / 100)

      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        throw new Error(
          `Harga dasar ${product.itemCode} tidak valid.`,
        )
      }

      finalPrice = round6(
        basePrice * (1 - discountOverride / 100),
      )

      if (!Number.isFinite(finalPrice) || finalPrice < 0) {
        throw new Error(
          `Harga akhir ${product.itemCode} tidak valid.`,
        )
      }

      discountApplied = discountOverride
    }

    return {
      product: {
        ...product,
        price: price.price,
        currency: price.currency,
        priceSource: price.source,
        discountApplied: price.discountApplied ?? null,
        discountSource: price.discountSource ?? null,
      },
      qty,
      price: finalPrice,
      currency: price.currency,
      priceSource: price.source,
      discountApplied,
      discountSource: price.discountSource ?? null,
      ...(discountOverride !== undefined
        ? { discountOverride }
        : {}),
      lineTotal:
        kind === 'order'
          ? round6(qty * finalPrice)
          : null,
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