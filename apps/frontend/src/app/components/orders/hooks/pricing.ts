import type { OrderLine } from './types'

export const getLinePricing = (line: OrderLine) => {
  const { product, qty, discountOverride } = line

  const currentPrice = Number(product.price ?? 0)
  const existingDiscount = Number(product.discountApplied ?? 0)
  const vatRate = Number(product.vatRate ?? 0)

  const hasExistingDiscount =
    Number.isFinite(existingDiscount) &&
    existingDiscount !== 0 &&
    existingDiscount < 100

  const basePrice = hasExistingDiscount
    ? currentPrice / (1 - existingDiscount / 100)
    : currentPrice

  const effectiveDiscount = discountOverride ?? existingDiscount

  const unitPrice =
    discountOverride !== undefined
      ? basePrice * (1 - effectiveDiscount / 100)
      : currentPrice

  const grossSubtotal = basePrice * qty
  const subtotal = unitPrice * qty
  const discountAmount = grossSubtotal - subtotal
  const vatAmount = subtotal * (vatRate / 100)
  const total = subtotal + vatAmount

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

export const getLineUnitPrice = (line: OrderLine) =>
  getLinePricing(line).unitPrice

export const getOrderPricing = (lines: OrderLine[]) =>
  lines.reduce(
    (result, line) => {
      const pricing = getLinePricing(line)

      return {
        totalQty: result.totalQty + line.qty,
        grossSubtotal: result.grossSubtotal + pricing.grossSubtotal,
        discountAmount: result.discountAmount + pricing.discountAmount,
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

export const buildOrderItems = (lines: OrderLine[]) =>
  lines.map(({ product, qty, discountOverride }) => ({
    itemCode: product.itemCode,
    qty: qty ?? 1,
    ...(discountOverride !== undefined
      ? { discountApplied: discountOverride }
      : {}),
  }))