import type {
  LinePricing,
  OrderPricing,
} from '@/lib/order'

export type SummaryLine = {
  product: {
    itemCode: string
    itemName: string
    salesUnit?: string | null
    purchaseUnit?: string | null
    purchasePackSize?: number | null
  }
  qty: number
  discountOverride?: number
  pricing: LinePricing
}

export type OrderSummaryProps = {
  lines: SummaryLine[]
  totals: OrderPricing

  isSavedDraft: boolean
  disabled?: boolean

  notes?: string
  onNotesChange?: (notes: string) => void

  onRemove: (itemCode: string) => void | Promise<void>
  onSetQty: (itemCode: string, qty: number) => void | Promise<void>

  onCancel: () => void | Promise<void>
  onSave: () => void | Promise<void>
  onSubmit: () => void | Promise<void>
}