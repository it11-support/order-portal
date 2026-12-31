import type {
  PricingLine,
  LinePricing,
  OrderPricing,
} from './types'

export const getLinePricing = (
  line: PricingLine,
): LinePricing => {
  const { product, qty, discountOverride } = line

  const currentPrice = Number(product.price ?? 0)
  const existingDiscount = Number(product.discountApplied ?? 0)
  const vatRate = Number(product.vatRate ?? 0)
  const vatFactor = 1 + vatRate / 100

  const finalPrice = Number(
    product.finalPrice ?? currentPrice * vatFactor
  )

  // Harga setelah diskon, sebelum PPN
  const netPrice = finalPrice / vatFactor

  const hasExistingDiscount =
    Number.isFinite(existingDiscount) &&
    existingDiscount !== 0 &&
    existingDiscount < 100

  // Harga sebelum diskon dan PPN
  const basePrice = hasExistingDiscount
    ? netPrice / (1 - existingDiscount / 100)
    : netPrice

  const effectiveDiscount =
    discountOverride ?? existingDiscount

  const unitPrice =
    discountOverride !== undefined
      ? basePrice * (1 - effectiveDiscount / 100)
      : netPrice

  const grossSubtotal = basePrice * qty
  const subtotal = unitPrice * qty
  const discountAmount = grossSubtotal - subtotal

  const total =
    discountOverride !== undefined
      ? subtotal * vatFactor
      : finalPrice * qty

  const vatAmount = total - subtotal

  return {
    basePrice,
    effectiveDiscount,
    unitPrice,
    grossSubtotal,
    discountAmount,
    subtotal,
    vatRate,
    vatAmount,
    total,
  }
}

export const getLineUnitPrice = (
  line: PricingLine,
): number => getLinePricing(line).unitPrice

export const getOrderPricing = (
  lines: readonly PricingLine[],
): OrderPricing =>
  lines.reduce<OrderPricing>(
    (result, line) => {
      const pricing = getLinePricing(line)

      return {
        totalQty: result.totalQty + line.qty,
        grossSubtotal:
          result.grossSubtotal + pricing.grossSubtotal,
        discountAmount:
          result.discountAmount + pricing.discountAmount,
        subtotal: result.subtotal + pricing.subtotal,
        vatAmount: result.vatAmount + pricing.vatAmount,
        total: result.total + pricing.total,
      }
    },
    {
      totalQty: 0,
      grossSubtotal: 0,
      discountAmount: 0,
      subtotal: 0,
      vatAmount: 0,
      total: 0,
    },
  )