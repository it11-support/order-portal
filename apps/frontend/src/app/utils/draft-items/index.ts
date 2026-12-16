type DraftProduct = {
  id: number | string
  itemCode?: string
  price?: number | null
  currency?: string | null
  priceSource?: string | null
  discountApplied?: number | null
}

type DraftItem<T extends DraftProduct> = {
  product?: T | null
  qty?: number | null
  price?: number | null
  currency?: string | null
  priceSource?: string | null
  discountOverride?: number | null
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

    const discountOverride = item.discountOverride ?? undefined

    return [
      {
        product: {
          ...item.product,
          itemCode: Number(item.product.itemCode),
          price:
            discountOverride !== undefined
              ? item.product.price ?? null
              : item.price ?? item.product.price ?? null,
          currency: item.currency ?? item.product.currency ?? null,
          priceSource: item.priceSource ?? item.product.priceSource ?? null,
        },
        qty: Math.max(1, item.qty ?? 1),
        discountOverride,
      },
    ]
  })