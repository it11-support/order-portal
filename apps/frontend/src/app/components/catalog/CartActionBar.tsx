import { useCart } from '@/app/contexts/CartContext'
import type { CartActionBarProps } from './types'

import { getLinePricing, getOrderPricing } from '@/lib'
import { OrderSummary } from '../common/order-summary'

const CartActionBar = ({
  cart,
  editingDraftId,
  savingDraft,
  onSave,
  onSubmit,
  onCancelDraft,
  notes,
  onNotesChange,
}: CartActionBarProps) => {
  const { setCart, remove, setQty } = useCart()

  if (cart.length === 0 && !editingDraftId) {
    return null
  }

  const summaryLines = cart.map((item) => ({
    product: {
      ...item.product,
      price: item.acceptedPrice ?? item.price ?? item.product.price ?? 0,
      finalPrice: item.product.finalPrice ?? undefined,
    },
    qty: item.qty ?? 1,
  }))

  const handleCancel = async () => {
    if (savingDraft) return

    if (editingDraftId) {
      await onCancelDraft(editingDraftId)
    } else {
      setCart([])
      onNotesChange('')
    }
  }

  console.log(getOrderPricing(summaryLines))

  const handleRemoveLine = async (itemCode: string) => {
    if (savingDraft) return

    await remove(itemCode)
  }

  const handleSetLineQty = (itemCode: string, qty: number) => {
    if (savingDraft) return

    const item = cart.find((line) => line.product.itemCode === itemCode)

    if (!item) return

    setQty(item.product, qty)
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-border bg-white/95 p-3 shadow-xl backdrop-blur-sm sm:bottom-6">
      {/* <ActiveDraftSummary
        cart={cart}
        isSavedDraft={Boolean(editingDraftId)}
        disabled={savingDraft}
        onCancel={() => {
          if (editingDraftId) {
            void onCancelDraft(editingDraftId)
          } else {
            setCart([])
          }
        }}
        onSave={onSave}
        onSubmit={onSubmit}
      /> */}
      <OrderSummary
        lines={summaryLines.map((line) => ({
          ...line,
          pricing: getLinePricing(line),
        }))}
        totals={getOrderPricing(summaryLines)}
        isSavedDraft={Boolean(editingDraftId)}
        disabled={savingDraft}
        onRemove={handleRemoveLine}
        onSetQty={handleSetLineQty}
        onCancel={handleCancel}
        onSave={onSave}
        onSubmit={onSubmit}
        notes={notes}
        onNotesChange={onNotesChange}
      />
    </div>
  )
}

export default CartActionBar
