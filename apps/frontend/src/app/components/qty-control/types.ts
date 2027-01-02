import { Product } from '@repo/shared'
import { useQtyControl } from './hooks/useQtyControl'

export type DiscountInputMode = 'percent' | 'finalPrice'

export type QtyControlProps = {
  product: Product
  cardcode?: string
  onContactSales?: (product: Product) => void
  qty?: number
  onQtyChange?: (itemCode: string, qty: number) => void
  onIncrease?: (product: Product) => void
  onDecrease?: (product: Product) => void
  onRemove?: (itemCode: string) => void
  onAdd?: (
    product: Product,
    qty: number,
    discountOverride?: number
  ) => void
  listMode?: boolean
  disabled?: boolean
  openRequest?: number
  onDialogClose?: () => void
}

export type SapPayload = Record<string, unknown> & {
  price?: number | string | null
  Price?: number | string | null
  actualPrice?: number | string | null
  ActualPrice?: number | string | null

  base?: number | string | null
  finalPrice?: number | string | null
  discount?: number | string | null

  vatGroup?: string | null
  vatRate?: number | string | null
  vatPercent?: number | string | null
  vatAmount?: number | string | null

  Available?: number | string | null
  available?: number | string | null

  currency?: string | null
  source?: string | null

  data?: SapPayload | null
}
export type QtyState = ReturnType<typeof useQtyControl>

export type CreditWarningDialogProps = Pick<
  QtyState,
  | 'product'
  | 'showCreditModal'
  | 'setShowCreditModal'
  | 'creditLimit'
  | 'balance'
  | 'remainingCredit'
>

export type PriceConfirmDialogProps = Pick<
  QtyState,
  | 'product'
  | 'showPriceConfirm'
  | 'hasPrice'
  | 'closeDialog'
  | 'handleAcceptPrice'
  | 'handleOpenInquiry'
>

export type QuantityDialogProps = Pick<
  QtyState,
  | 'product'
  | 'qty'
  | 'disabled'
  | 'showQtyDialog'
  | 'closeDialog'
  | 'handleConfirmQty'

  // Units
  | 'salesUnit'
  | 'purchaseUnit'
  | 'purchasePackSize'
  | 'selectedUnit'
  | 'dialogQty'
  | 'dialogQuantity'
  | 'dialogUnitRef'
  | 'canConvert'
  | 'convertedQty'
  | 'validConvertedQty'
  | 'handleDialogQtyChange'
  | 'handleDialogUnitChange'
  | 'decreaseDialogQty'
  | 'increaseDialogQty'

  // SAP
  | 'sapPrice'
  | 'sapChecking'
  | 'sapCheckError'
  | 'stockChecked'
  | 'priceChecked'

  // Pricing
  | 'basePrice'
  | 'netPrice'
  | 'finalPrice'
  | 'vatRate'

  // Discount
  | 'canEditDiscount'
  | 'discountInputMode'
  | 'discountInput'
  | 'discountOverride'
  | 'validDiscount'
  | 'handleDiscountModeChange'
  | 'handleDiscountInputChange'
  | 'showDiscountEditor'
  | 'draftDiscount'
  | 'effectiveDiscount'
  | 'handleOpenDiscount'
  | 'handleCancelDiscount'
  | 'handleApplyDiscount'
  | 'handleResetDiscount'
>
