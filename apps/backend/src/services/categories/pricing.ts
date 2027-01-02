
import { pricesForCatalog } from '@/services/pricing/resolver'
import type { CatalogProduct } from './catalog'
import { unique } from '@/utils'

type CatalogPrices = Awaited<ReturnType<typeof pricesForCatalog>>

const pendingCatalogPrices = new Map<
  string,
  Promise<CatalogPrices>
>()

const pricePriority = (source?: string): number => {
  if (source === 'actual') return 0
  if (source === 'pricelist') return 1
  return 2
}

export const resolveCatalogPrices = (
  customerId: bigint | null,
  products: Pick<CatalogProduct, 'itemCode'>[],
): Promise<CatalogPrices> => {
  if (customerId === null || products.length === 0) {
    return Promise.resolve(new Map())
  }

  const itemCodes = unique(
    products.map((product) => product.itemCode),
  ).sort()

  const key = JSON.stringify([
    String(customerId),
    itemCodes,
  ])

  const existing = pendingCatalogPrices.get(key)

  if (existing) {
    return existing
  }

  const pending = pricesForCatalog(customerId, itemCodes)
    .finally(() => {
      pendingCatalogPrices.delete(key)
    })

  pendingCatalogPrices.set(key, pending)

  return pending
}

export const filterAndSortProducts = (
  products: CatalogProduct[],
  prices: CatalogPrices,
  hasPriceCustomer: boolean,
  priceSource: string,
): CatalogProduct[] => {
  const ranked: {
    product: CatalogProduct
    priority: number
  }[] = []

  for (const product of products) {
    const resolved = prices.get(product.itemCode)

    if (hasPriceCustomer) {
      const finalPrice =
        resolved?.finalPrice == null
          ? NaN
          : Number(resolved.finalPrice)

      if (!Number.isFinite(finalPrice) || finalPrice <= 0) {
        continue
      }
    }

    if (priceSource && resolved?.source !== priceSource) {
      continue
    }

    ranked.push({
      product,
      priority: pricePriority(resolved?.source),
    })
  }

  ranked.sort(
    (a, b) =>
      a.priority - b.priority ||
      productNameCollator.compare(
        a.product.itemName,
        b.product.itemName,
      ),
  )

  return ranked.map(({ product }) => product)
}

const productNameCollator = new Intl.Collator('id', {
  sensitivity: 'base',
})