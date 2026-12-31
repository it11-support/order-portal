export interface Product {
  id: number
  itemCode: string
  itemName: string
  foreignName?: string
  productGroupCode?: number
  productGroupName?: string
  productCategory: string
  isDistributor: boolean
  salesUnit?: string
  purchaseUnit?: string
  purchasePackSize?: number
  salesPackSize?: number
  salesPackUnit?: string
  launchDate?: Date | string
  lastInvoiceDate?: Date | string
  lastInvoicePrice?: number | null
  discountApplied?: number | null
  isActive: boolean
  priceIncreased?: boolean
  priceDifference?: number | null
  priceIncreasePercent?: number | null
  currentPrice?: number | null
  /** Effective net price for the viewing customer. Null when no price is set. */
  price?: number | null
  finalPrice?: number | null
  lastInvoiceFinalPrice?: number | null
  vatGroup?: string | null
  vatRate?: number | null
  currency?: string | null
  /** actual = this customer's last invoice price, pricelist = never bought it yet. */
  priceSource?: 'actual' | 'pricelist' | null
  createdAt: Date | string
  updatedAt: Date | string
  isFavorite?: boolean
}