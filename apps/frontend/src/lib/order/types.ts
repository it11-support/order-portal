export type PricingProduct = {
  price?: number | null
  finalPrice?: number | null
  discountApplied?: number | null
  vatRate?: number | null
}

export type PricingLine = {
  product: PricingProduct
  qty: number
  discountOverride?: number
}

export type LinePricing = {
  basePrice: number
  effectiveDiscount: number
  unitPrice: number
  grossSubtotal: number
  discountAmount: number
  subtotal: number
  vatRate: number
  vatAmount: number
  total: number
}

export type OrderPricing = {
  totalQty: number
  grossSubtotal: number
  discountAmount: number
  subtotal: number
  vatAmount: number
  total: number
}

export type OrderItemLine = {
  product: {
    itemCode: string
  }
  qty: number
  discountOverride?: number
}