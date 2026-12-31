type DraftProduct = {
  id: number | string
  itemCode?: string
  price?: number | null
  currency?: string | null
  priceSource?: string | null
  finalPrice?: number | null
  discountApplied?: number | null
}

type DraftItem<T extends DraftProduct> = {
  product?: T | null
  qty?: number | null
  price?: number | null
  currency?: string | null
  priceSource?: string | null
  discountOverride?: number | null
  finalPrice?: number | null
  lineTotal?: number | null
  discountApplied?: number | null
}

export const mapDraftItemsToCart = <T extends DraftProduct>(
  items: DraftItem<T>[],
): Array<{
  product: T
  qty: number
  discountOverride?: number
}> =>
  items.flatMap((item) => {
    if (item.product?.itemCode == null) return []

    const qty = Math.max(1, item.qty ?? 1)
    const discountOverride = item.discountOverride ?? undefined

    const finalPrice =
      item.finalPrice ??
      item.product.finalPrice ??
      (item.lineTotal != null ? item.lineTotal / qty : null)

    return [
      {
        product: {
          ...item.product,

          itemCode: String(item.product.itemCode),

          price: item.price ?? item.product.price ?? null,

          finalPrice,

          currency: item.currency ?? item.product.currency ?? null,

          priceSource:
            item.priceSource ?? item.product.priceSource ?? null,

          discountApplied:
            item.discountApplied ??
            item.product.discountApplied ??
            null,
        },

        qty,
        discountOverride,
      },
    ]
  })