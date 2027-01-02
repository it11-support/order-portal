import { Product } from "../product"

export interface CartItem {
  product: Product
  qty?: number
  /** Price the customer accepted when the item was added. */
  acceptedPrice?: number | null
  /** Unit price recorded on a submitted order line, snapshotted server-side. */
  price?: number | null
  finalPrice?: number | null
  discountApplied?: number | null
  currency?: string | null
  lineTotal?: number | null
  priceSource?: 'actual' | 'pricelist' | null
  discountOverride?: number
}

export type CartDraftSectionProps = {
  onOpenDraft: (_id: string) => void
  activeDraftId?: string | null
}

export type CartLine = {
  product: { itemCode: string }
  qty?: number
}