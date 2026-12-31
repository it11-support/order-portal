import { pricesForCatalog } from '@/services/pricing/resolver'
import type { CatalogProduct } from './catalog'
import { asFiniteNumber, type PriceChange } from './price-changes'
import { normalizeItemCode, round6 } from '@/utils'

export const serializeCatalogProducts = (
  products: CatalogProduct[],
  prices: Awaited<ReturnType<typeof pricesForCatalog>>,
  changes: Map<string, PriceChange>,
) => {
  return products.map((product) => {
    const resolved = prices.get(product.itemCode)

    const change = changes.get(
      normalizeItemCode(product.itemCode),
    )

    const catalogPrice = asFiniteNumber(resolved?.price)

    const finalPrice = asFiniteNumber(
      resolved?.finalPrice,
    )

    const lastInvoiceFinalPrice = asFiniteNumber(
      resolved?.lastInvoiceFinalPrice,
    )

    return {
      ...product,

      // Pricing
      price:
        catalogPrice === null
          ? null
          : round6(catalogPrice),

      finalPrice,
      currency: resolved?.currency ?? null,
      priceSource: resolved?.source ?? null,

      // VAT
      vatGroup: resolved?.vatGroup ?? null,
      vatRate: resolved?.vatRate ?? null,

      // Invoice history
      lastInvoice: change?.lastInvoice ?? null,

      lastInvoiceDate:
        resolved?.lastInvoiceDate ??
        change?.lastInvoiceDate ??
        null,

      lastInvoicePrice:
        resolved?.lastInvoicePrice ??
        change?.lastInvoicePrice ??
        null,

      lastInvoiceBasePrice:
        resolved?.lastInvoiceBasePrice ??
        change?.lastInvoiceBasePrice ??
        null,

      lastInvoiceFinalPrice,

      // Discount
      discountApplied:
        resolved?.discountApplied ??
        change?.discountApplied ??
        null,

      discountSource:
        resolved?.discountSource ??
        change?.discountSource ??
        null,

      // Legacy price changes
      currentPrice: change?.currentPrice ?? null,
      priceDifference: change?.priceDifference ?? null,
      priceIncreasePercent:
        change?.priceIncreasePercent ?? null,
      priceIncreased: change?.priceIncreased ?? false,
    }
  })
}
