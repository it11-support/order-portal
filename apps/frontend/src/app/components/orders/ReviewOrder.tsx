import { formatRupiah } from '@/lib/formatCurrency'
import type { Customer } from '@repo/shared'
import { ArrowLeft, Minus, Plus, Trash2 } from 'lucide-react'
import { getLinePricing, getOrderPricing, OrderLine } from './hooks'

type SelectedCustomer = Pick<Customer, 'id' | 'CardName'> & Partial<Customer>

type ReviewOrderProps = {
  selectedCustomer: SelectedCustomer | null
  lines: OrderLine[]
  totalQty: number
  total: number
  notes: string
  posting: boolean
  activeDraftId: string | null

  onBack: () => void
  onCancelDraft: (draftId: string) => void | Promise<void>
  onSaveDraft: () => void | Promise<void>
  onRemoveLine: (productId: string) => void
  onSetLineQty: (productId: string, qty: number) => void
  onNotesChange: (value: string) => void
}

const ReviewOrder = ({
  selectedCustomer,
  lines,
  notes,
  posting,
  activeDraftId,
  onBack,
  onCancelDraft,
  onSaveDraft,
  onRemoveLine,
  onSetLineQty,
  onNotesChange,
}: ReviewOrderProps) => {
  const { totalQty, grossSubtotal, discountAmount, vatAmount, total } = getOrderPricing(lines)

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {/* HEADER */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
        <h2 className="text-base font-bold tracking-tight text-slate-900">Review Pesanan</h2>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-sky-700 transition-colors hover:bg-sky-50"
        >
          <ArrowLeft size={14} />
          Ubah
        </button>

        {activeDraftId && (
          <button
            type="button"
            onClick={() => onCancelDraft(activeDraftId)}
            disabled={posting}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 size={14} />
            Hapus Draft
          </button>
        )}

        <button
          type="button"
          onClick={() => void onSaveDraft()}
          disabled={posting}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-50 disabled:opacity-50"
        >
          Simpan draft
        </button>
      </div>

      {/* CUSTOMER */}
      <div className="border-b border-slate-100 px-4 py-3.5">
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Customer
        </p>

        <p className="text-sm font-bold text-slate-900">{selectedCustomer?.CardName}</p>

        <p className="mt-0.5 font-mono text-[11px] text-slate-500">{selectedCustomer?.CardCode}</p>
      </div>

      {/* ITEMS */}
      <div className="px-4 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-700">Rincian Produk</h3>

          <span className="text-[11px] text-slate-400">{lines.length} produk</span>
        </div>

        <div className="divide-y divide-slate-100">
          {lines.map((line) => {
            const productId = String(line.product.id)

            const { basePrice, unitPrice, effectiveDiscount, subtotal } = getLinePricing(line)

            const hasDiscount = effectiveDiscount !== 0
            const hasOverride = line.discountOverride !== undefined

            return (
              <div key={productId} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold leading-snug text-slate-900">
                      {line.product.itemName}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {hasDiscount && (
                        <span className="text-[11px] text-slate-400 line-through">
                          {formatRupiah(basePrice)}
                        </span>
                      )}

                      <span className="text-[11px] font-medium text-slate-600">
                        {formatRupiah(unitPrice)} / {line.product.salesUnit || 'unit'}
                      </span>

                      {hasDiscount && (
                        <span
                          className={`text-[11px] font-medium ${
                            effectiveDiscount > 0 ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {effectiveDiscount > 0 ? '-' : '+'}
                          {Math.abs(effectiveDiscount).toLocaleString('id-ID', {
                            maximumFractionDigits: 2,
                          })}
                          %
                        </span>
                      )}

                      {hasOverride && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                          Manual
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveLine(productId)}
                    aria-label={`Hapus ${line.product.itemName}`}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                    <button
                      type="button"
                      aria-label={`Kurangi ${line.product.itemName}`}
                      onClick={() => {
                        if (line.qty <= 1) {
                          onRemoveLine(productId)
                        } else {
                          onSetLineQty(productId, line.qty - 1)
                        }
                      }}
                      className="flex h-8 w-8 items-center justify-center text-slate-500 hover:text-sky-700"
                    >
                      <Minus size={14} />
                    </button>

                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={line.qty}
                      aria-label={`Quantity ${line.product.itemName}`}
                      onChange={(event) => {
                        const qty = Number(event.target.value)

                        if (Number.isSafeInteger(qty) && qty > 0) {
                          onSetLineQty(productId, qty)
                        }
                      }}
                      className="h-8 w-10 border-x border-slate-100 bg-transparent text-center text-xs font-semibold text-slate-800 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />

                    <button
                      type="button"
                      aria-label={`Tambah ${line.product.itemName}`}
                      onClick={() => onSetLineQty(productId, line.qty + 1)}
                      className="flex h-8 w-8 items-center justify-center text-slate-500 hover:text-sky-700"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <p className="text-sm font-semibold tabular-nums text-slate-900">
                    {formatRupiah(subtotal)}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* TOTAL */}
      <div className="mx-4 mt-2 border-t border-slate-200 py-4">
        <div className="space-y-2 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span>Total unit</span>
            <span className="font-semibold tabular-nums">{totalQty}</span>
          </div>

          <div className="flex items-center justify-between">
            <span>Subtotal</span>
            <span className="font-medium tabular-nums">{formatRupiah(grossSubtotal)}</span>
          </div>

          {Math.abs(discountAmount) > 0.000001 && (
            <div className="flex items-center justify-between">
              <span>{discountAmount > 0 ? 'Diskon' : 'Markup'}</span>

              <span
                className={`font-medium tabular-nums ${
                  discountAmount > 0 ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {discountAmount > 0 ? '-' : '+'}
                {formatRupiah(Math.abs(discountAmount))}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span>PPN</span>
            <span className="font-medium tabular-nums">{formatRupiah(vatAmount)}</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-200 pt-3">
          <span className="text-sm font-bold text-slate-800">Total Pesanan</span>

          <span className="text-xl font-bold tracking-tight tabular-nums text-slate-900">
            {formatRupiah(total)}
          </span>
        </div>
      </div>

      {/* NOTES */}
      <div className="border-t border-slate-100 px-4 py-4">
        <label
          htmlFor="order-notes"
          className="mb-2 block text-[11px] font-semibold text-slate-600"
        >
          Catatan untuk Customer
          <span className="ml-1 font-normal text-slate-400">(Opsional)</span>
        </label>

        <textarea
          id="order-notes"
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          rows={3}
          placeholder="Tambahkan instruksi atau catatan pesanan..."
          className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </div>
    </section>
  )
}

export default ReviewOrder
