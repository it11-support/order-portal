import { useRef, useState } from 'react'
import { Repeat } from 'lucide-react'

import { useAuth } from '@contexts'
import type { ReorderItem } from '@repo/shared'

import ReorderDialog from './ReorderDialog'
import { useReorder } from './hooks'
import { useNavigate } from 'react-router-dom'

type ReorderButtonProps = {
  orderId: string
  canReorder?: boolean
  onAddItems: (items: ReorderItem[]) => void | Promise<void>
}

const ReorderButton = ({ orderId, canReorder = false, onAddItems }: ReorderButtonProps) => {
  const { isCustomer } = useAuth()
  const navigate = useNavigate()

  const [visible, setVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const subscribingRef = useRef(false)

  const { items, unavailableItems, isLoading, error, loadReorder, reset } = useReorder(orderId)

  const handleOpen = () => {
    setSubmitError(null)
    reset()
    setVisible(true)

    void loadReorder()
  }

  const handleClose = () => {
    if (subscribingRef.current) return

    setVisible(false)
    setSubmitError(null)
    reset()
  }

  const handleConfirm = async (selectedItems: ReorderItem[]) => {
    if (!selectedItems.length || subscribingRef.current) {
      return
    }

    subscribingRef.current = true
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      await onAddItems(selectedItems)

      setVisible(false)
      reset()
      navigate('/katalog')
    } catch {
      setSubmitError('Gagal menambahkan produk ke keranjang.')
    } finally {
      subscribingRef.current = false
      setIsSubmitting(false)
    }
  }

  if (!isCustomer || !canReorder) {
    return null
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={visible || isLoading || isSubmitting}
        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-primary px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Repeat size={14} />
        Pesan Lagi
      </button>

      <ReorderDialog
        visible={visible}
        items={items}
        unavailableItems={unavailableItems}
        isLoading={isLoading}
        isSubmitting={isSubmitting}
        error={submitError || error}
        onClose={handleClose}
        onConfirm={(selectedItems) => void handleConfirm(selectedItems)}
      />
    </>
  )
}

export default ReorderButton
