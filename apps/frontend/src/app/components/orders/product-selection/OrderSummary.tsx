import { useState } from 'react'
import { ChevronDown, ClipboardList, Minus, Plus, Save, Send, Trash2 } from 'lucide-react'
import type { ProductSelectionProps } from './types'
import { formatRupiah } from '@/lib/formatCurrency'
import { getLinePricing, getOrderPricing } from '../hooks'

type OrderSummaryProps = Pick<
  ProductSelectionProps['order'],
  | 'lines'
  | 'totalQty'
  | 'total'
  | 'notes'
  | 'onNotesChange'
  | 'onRemoveLine'
  | 'onSetLineQty'
  | 'onClear'
  | 'onSubmit'
> &
  Pick<ProductSelectionProps['customer'], 'activeDraftId' | 'posting' | 'onSaveDraft'>

const OrderSummary = ({
  lines,
  notes,
  activeDraftId,
  posting,
  onNotesChange,
  onRemoveLine,
  onSetLineQty,
  onClear,
  onSaveDraft,
  onSubmit,
}: OrderSummaryProps) => {
  const [summaryExpanded, setSummaryExpanded] = useState(false)

  const { totalQty, grossSubtotal, discountAmount, vatAmount, total } = getOrderPricing(lines)

  const isSavedDraft = Boolean(activeDraftId)
  const isEmpty = lines.length === 0
  const clearLabel = isSavedDraft ? 'Hapus Draft' : 'Kosongkan'

  const handleSaveDraft = async () => {
    if (posting || isEmpty) return

    await onSaveDraft()
    setSummaryExpanded(false)
  }

  return (
    <section className="min-w-0">
      {/* Summary header */}
      <button
        type="button"
        onClick={() => setSummaryExpanded((expanded) => !expanded)}
        aria-expanded={summaryExpanded}
        aria-controls="order-summary-content"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <ClipboardList size={18} />
          </span>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">
              {isSavedDraft ? 'Draft Aktif' : 'Order Baru'}
            </h3>

            <p className="text-xs text-muted-foreground">
              {lines.length} produk · {totalQty} unit
            </p>

            {!summaryExpanded && notes.trim() && (
              <p className="mt-0.5 truncate text-[11px] text-slate-500">{notes}</p>
            )}
          </div>
        </div>

        <span className="flex shrink-0 items-center gap-2">
          <span className="text-sm font-bold tabular-nums text-slate-900">
            {formatRupiah(total)}
          </span>

          <ChevronDown
            size={16}
            className={`text-slate-500 transition-transform ${summaryExpanded ? 'rotate-180' : ''}`}
          />
        </span>
      </button>

      {/* Expanded content */}
      {summaryExpanded && (
        <div
          id="order-summary-content"
          className="max-h-[55dvh] overflow-y-auto border-t border-border"
        >
          {/* Order lines */}
          <div className="divide-y divide-border">
            {isEmpty && (
              <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                Belum ada produk dalam pesanan.
              </div>
            )}

            {lines.map((line, index) => {
              const productId = String(line.product.id)

              const { basePrice, unitPrice, effectiveDiscount, subtotal } = getLinePricing(line)

              const hasDiscount = effectiveDiscount !== 0
              const hasOverride = line.discountOverride !== undefined

              return (
                <div key={productId} className="px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 shrink-0 font-mono text-[11px] text-slate-400">
                      {String(index + 1).padStart(2, '0')}
                    </span>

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
                      disabled={posting}
                      onClick={() => onRemoveLine(productId)}
                      aria-label={`Hapus ${line.product.itemName}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between pl-8">
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300 bg-white">
                      <button
                        type="button"
                        disabled={posting}
                        aria-label={`Kurangi ${line.product.itemName}`}
                        onClick={() => {
                          if (line.qty <= 1) {
                            onRemoveLine(productId)
                          } else {
                            onSetLineQty(productId, line.qty - 1)
                          }
                        }}
                        className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <Minus size={14} />
                      </button>

                      <span className="flex h-8 min-w-9 items-center justify-center border-x border-slate-300 px-2 text-xs font-bold tabular-nums text-slate-900">
                        {line.qty}
                      </span>

                      <button
                        type="button"
                        disabled={posting}
                        aria-label={`Tambah ${line.product.itemName}`}
                        onClick={() => onSetLineQty(productId, line.qty + 1)}
                        className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pricing summary */}
          <div className="border-t border-border bg-slate-50 px-4 py-4">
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

            <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
              <span className="text-sm font-bold text-slate-800">Total pesanan</span>

              <span className="text-lg font-extrabold tabular-nums tracking-tight text-slate-900">
                {formatRupiah(total)}
              </span>
            </div>
          </div>

          {/* Order notes */}
          <div className="space-y-2 border-t border-border px-4 py-3">
            <label
              htmlFor="order-summary-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Catatan Pesanan
              <span className="ml-1 font-normal text-muted-foreground">(Opsional)</span>
            </label>

            <textarea
              id="order-summary-notes"
              value={notes}
              disabled={posting}
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder="Tambahkan catatan pesanan..."
              rows={2}
              className="w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-slate-400 focus:border-accent focus:ring-1 focus:ring-accent disabled:opacity-50"
            />
          </div>
        </div>
      )}

      {/* Persistent action buttons */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => void onClear()}
          disabled={posting || (isEmpty && !isSavedDraft)}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border border-red-200 px-2 py-2 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 sm:flex-row sm:text-xs"
        >
          <Trash2 size={16} className="shrink-0" />
          <span>{clearLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleSaveDraft()}
          disabled={posting || isEmpty}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border border-accent px-2 py-2 text-[11px] font-semibold text-accent hover:bg-accent/5 disabled:opacity-50 sm:flex-row sm:text-xs"
        >
          <Save size={16} className="shrink-0" />
          <span>Simpan Draft</span>
        </button>

        <button
          type="button"
          onClick={() => void onSubmit()}
          disabled={posting || isEmpty}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg bg-accent px-2 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:flex-row sm:text-xs"
        >
          <Send size={16} className="shrink-0" />
          <span>Kirim Order</span>
        </button>
      </div>

      {posting && (
        <p role="status" className="mt-2 text-center text-[11px] text-muted-foreground">
          Memproses pesanan...
        </p>
      )}
    </section>
  )
}

export default OrderSummary
