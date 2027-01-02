import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Send,
  Loader2,
  MessageSquare,
  Info,
  Trash2,
} from 'lucide-react'



import type { Product, Inquiry } from '@repo/shared'
import { useInquiryActions } from './hooks'
import { formatRupiah } from '@/lib/formatCurrency'

type Props = {
  open: boolean
  onClose: () => void
  products?: Product[]
  onSuccess?: (inquiry: Inquiry) => void
}

type DraftItem = {
  product: Product
  quantity: string
  requestedPrice: string
}

const getErrorMessage = (error: unknown): string => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
    const response = error.response

    if (
      typeof response === 'object' &&
      response !== null &&
      'data' in response
    ) {
      const data = response.data

      if (
        typeof data === 'object' &&
        data !== null &&
        'message' in data &&
        typeof data.message === 'string'
      ) {
        return data.message
      }
    }
  }

  return 'Gagal mengirim inquiry. Silakan coba lagi.'
}

const InquiryDialogContent = ({
  onClose,
  products = [],
  onSuccess,
}: Omit<Props, 'open'>) => {
  const { createInquiry, isCreating } = useInquiryActions()

  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const [items, setItems] = useState<DraftItem[]>(() =>
    products.map((product) => ({
      product,
      quantity: '',
      requestedPrice: '',
    })),
  )

  const updateItem = (
    itemCode: string,
    field: 'quantity' | 'requestedPrice',
    value: string,
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.product.itemCode === itemCode
          ? { ...item, [field]: value }
          : item,
      ),
    )
  }

  const removeItem = (itemCode: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => item.product.itemCode !== itemCode,
      ),
    )
  }

  const handleClose = () => {
    if (isCreating) return

    onClose()
  }

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (isCreating) return

    setError('')

    if (!notes.trim()) {
      setError('Catatan wajib diisi.')
      return
    }

    let inquiry: Inquiry

    try {
      inquiry = await createInquiry({
        notes: notes.trim(),

        items: items.map((item) => ({
          itemCode: item.product.itemCode,

          quantity: item.quantity
            ? Number(item.quantity)
            : null,

          unit: item.product.salesUnit || null,

          requestedPrice: item.requestedPrice
            ? Number(item.requestedPrice)
            : null,
        })),
      })
    } catch (err) {
      setError(getErrorMessage(err))
      return
    }

    onSuccess?.(inquiry)
    onClose()
  }

  return createPortal(
    <div
      className="
        fixed inset-0 z-100
        flex items-end justify-center
        bg-black/50 p-0
        sm:items-center sm:p-4
      "
      onClick={handleClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-dialog-title"
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        className="
          flex w-full max-w-lg flex-col
          max-h-[90dvh]
          overflow-hidden
          rounded-t-2xl bg-white shadow-xl
          sm:rounded-2xl
        "
      >
        {/* Header */}
        <div className="flex items-start gap-3 border-b border-border p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
            <MessageSquare size={20} />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="inquiry-dialog-title"
              className="font-semibold text-foreground"
            >
              Kirim Inquiry
            </h2>

            <p className="mt-0.5 text-xs text-muted-foreground">
              Sampaikan kebutuhan Anda kepada sales.
            </p>
          </div>

          <button
            type="button"
            aria-label="Tutup inquiry"
            onClick={handleClose}
            disabled={isCreating}
            className="rounded-lg p-2 hover:bg-secondary"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-4">
          {items.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  Produk
                </span>

                <span className="text-xs text-muted-foreground">
                  {items.length} produk
                </span>
              </div>

              {items.map((item) => {
                const { product } = item

                const currentPrice =
                  product.finalPrice ?? product.price

                return (
                  <div
                    key={product.itemCode}
                    className="space-y-3 rounded-xl border border-border p-3"
                  >
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">
                          {product.itemCode}
                        </p>

                        <p className="mt-1 text-sm font-semibold">
                          {product.itemName}
                        </p>

                        {currentPrice != null &&
                          currentPrice > 0 && (
                            <p className="mt-1 text-sm font-semibold text-foreground">
                              {formatRupiah(currentPrice)}

                              <span className="ml-1 text-xs font-normal text-muted-foreground">
                                / {product.salesUnit || 'unit'}
                              </span>
                            </p>
                          )}
                      </div>

                      <button
                        type="button"
                        aria-label={`Hapus ${product.itemName}`}
                        disabled={isCreating}
                        onClick={() =>
                          removeItem(product.itemCode)
                        }
                        className="rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Quantity */}
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium">
                          Jumlah
                        </span>

                        <div className="flex items-center rounded-lg border border-border">
                          <input
                            type="number"
                            min="0.000001"
                            step="0.000001"
                            value={item.quantity}
                            disabled={isCreating}
                            placeholder="Opsional"
                            onChange={(event) =>
                              updateItem(
                                product.itemCode,
                                'quantity',
                                event.target.value,
                              )
                            }
                            className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm outline-none"
                          />

                          <span className="pr-3 text-xs text-muted-foreground">
                            {product.salesUnit || 'unit'}
                          </span>
                        </div>
                      </label>

                      {/* Requested price */}
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium">
                          Harga diminta
                        </span>

                        <div className="flex items-center rounded-lg border border-border">
                          <span className="pl-3 text-sm text-muted-foreground">
                            Rp
                          </span>

                          <input
                            type="number"
                            min="1"
                            step="1"
                            value={item.requestedPrice}
                            disabled={isCreating}
                            placeholder="Opsional"
                            onChange={(event) =>
                              updateItem(
                                product.itemCode,
                                'requestedPrice',
                                event.target.value,
                              )
                            }
                            className="w-full min-w-0 bg-transparent px-2 py-2.5 text-sm outline-none"
                          />
                        </div>
                      </label>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <label
              htmlFor="inquiry-notes"
              className="text-sm font-medium"
            >
              Catatan
              <span className="ml-1 text-red-500">*</span>
            </label>

            <textarea
              id="inquiry-notes"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value)
                setError('')
              }}
              disabled={isCreating}
              required
              maxLength={2000}
              rows={4}
              placeholder="Tuliskan permintaan harga, ketersediaan stok, informasi produk, atau kebutuhan lainnya..."
              className="
                w-full resize-none rounded-xl
                border border-border bg-white
                px-3 py-3 text-sm outline-none
                focus:border-primary
              "
            />

            <p className="text-right text-[11px] text-muted-foreground">
              {notes.length}/2000
            </p>
          </div>

          {/* Information */}
          <div className="flex items-start gap-2 rounded-xl bg-secondary p-3">
            <Info
              size={16}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />

            <p className="text-xs leading-relaxed text-muted-foreground">
              Inquiry akan diteruskan kepada sales Anda.
              Anda akan menerima notifikasi setelah sales
              memberikan respons.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-xs text-red-600"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-border p-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isCreating}
            className="
              flex-1 rounded-xl border border-border
              px-4 py-3 text-sm font-semibold
              hover:bg-secondary
              disabled:opacity-50
            "
          >
            Batal
          </button>

          <button
            type="submit"
            disabled={isCreating || !notes.trim()}
            className="
              flex flex-2 items-center justify-center
              gap-2 rounded-xl bg-primary px-4 py-3
              text-sm font-semibold text-primary-foreground
              disabled:opacity-50
            "
          >
            {isCreating ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}

            {isCreating ? 'Mengirim...' : 'Kirim Inquiry'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}

export const InquiryDialog = ({
  open,
  ...props
}: Props) => {
  if (!open) return null

  return <InquiryDialogContent {...props} />
}