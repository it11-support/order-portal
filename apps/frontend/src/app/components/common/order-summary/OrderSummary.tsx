import { useId, useState } from 'react'
import {
  ChevronDown,
  ClipboardList,
  Maximize2,
  Minus,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react'

import { formatRupiah } from '@/lib/formatCurrency'
import type { OrderSummaryProps } from './types'

type UnitMode = 'sales' | 'purchase'

const OrderSummary = ({
  lines,
  totals,
  isSavedDraft,
  disabled = false,
  notes = '',
  onNotesChange,
  onRemove,
  onSetQty,
  onCancel,
  onSave,
  onSubmit,
}: OrderSummaryProps) => {
  const [expanded, setExpanded] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [unitModes, setUnitModes] = useState<Record<string, UnitMode>>({})
  const contentId = useId()
  const notesId = useId()

  const isEmpty = lines.length === 0

  const { grossSubtotal, discountAmount, vatAmount, total } = totals

  const clearLabel = isSavedDraft ? 'Hapus Draft' : 'Kosongkan'

  const handleRemove = async (itemCode: string) => {
    if (disabled) return

    await onRemove(itemCode)
  }

  const handleSetQty = async (itemCode: string, qty: number) => {
    if (disabled) return

    if (qty <= 0) {
      await handleRemove(itemCode)
      return
    }

    await onSetQty(itemCode, qty)
  }

  const handleSave = async () => {
    if (disabled || isEmpty) return

    await onSave()
    setExpanded(false)
  }

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        aria-label="Buka ringkasan pesanan"
        className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <ClipboardList size={18} />
          </span>

          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">
              {isSavedDraft ? 'Draft Aktif' : 'Order Baru'}
            </p>

            <p className="text-xs text-muted-foreground">{lines.length} produk</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <span className="text-sm font-bold tabular-nums text-slate-900">
            {formatRupiah(total)}
          </span>

          <Maximize2 size={16} className="text-slate-500" />
        </div>
      </button>
    )
  }

  return (
    <section className="min-w-0">
      {/* Header */}
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={expanded ? contentId : undefined}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-lg px-4 py-3 text-left transition-colors hover:bg-slate-50"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <ClipboardList size={18} />
            </span>

            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900">
                {isSavedDraft ? 'Draft Aktif' : 'Order Baru'}
              </h3>

              <p className="text-xs text-muted-foreground">{lines.length} produk</p>

              {!expanded && notes.trim() && (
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
              className={`text-slate transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMinimized(true)}
          aria-label="Minimalkan ringkasan pesanan"
          title="Minimalkan"
          className="flex h-8 w-8 shrink-0 items-center justify-center text-slate transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <Minus size={16} />
        </button>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div id={contentId} className="max-h-[55dvh] overflow-y-auto border-t border-border">
          {/* Order lines */}
          <div className="divide-y divide-border">
            {isEmpty && (
              <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                Belum ada produk dalam pesanan.
              </div>
            )}

            {lines.map((line, index) => {
              const { product, qty, pricing } = line

              const itemCode = product.itemCode

              const { unitPrice, effectiveDiscount, subtotal, vatRate, vatAmount } = pricing

              const hasDiscount = effectiveDiscount !== 0

              const hasOverride = line.discountOverride !== undefined

              const hasVat = vatRate > 0

              const salesUnit = product.salesUnit || 'PCS'
              const purchaseUnit = product.purchaseUnit
              const purchasePackSize = Number(product.purchasePackSize ?? 1)

              const canConvert =
                Boolean(purchaseUnit) &&
                purchaseUnit !== salesUnit &&
                Number.isFinite(purchasePackSize) &&
                purchasePackSize > 0

              const canUsePurchaseUnit =
                canConvert && qty > 0 && Number.isInteger(qty / purchasePackSize)

              const preferredUnit =
                unitModes[itemCode] ?? (canUsePurchaseUnit ? 'purchase' : 'sales')

              const unitMode: UnitMode =
                preferredUnit === 'purchase' && canUsePurchaseUnit ? 'purchase' : 'sales'

              const factor = unitMode === 'purchase' ? purchasePackSize : 1
              const displayQty = qty / factor

              const handleUnitChange = async (nextUnit: UnitMode) => {
                if (disabled || (nextUnit === 'purchase' && !canConvert)) return

                if (nextUnit === 'purchase') {
                  const purchaseQty = Math.max(1, Math.round(qty / purchasePackSize))
                  const nextQty = purchaseQty * purchasePackSize

                  if (nextQty !== qty) {
                    await handleSetQty(itemCode, nextQty)
                  }
                }

                setUnitModes((prev) => ({
                  ...prev,
                  [itemCode]: nextUnit,
                }))
              }

              return (
                <div key={itemCode} className="px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 w-5 shrink-0 font-mono text-[11px] text-slate-400">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-snug text-slate-900">
                        {product.itemName}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[11px] font-medium text-slate-600">
                          {formatRupiah(unitPrice)} / {product.salesUnit || 'unit'}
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
                      disabled={disabled}
                      onClick={() => void handleRemove(itemCode)}
                      aria-label={`Hapus ${product.itemName}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Quantity and subtotal */}
                  <div className="mt-3 flex flex-wrap items-start justify-between gap-2 pl-8">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <div className="inline-flex shrink-0 items-center overflow-hidden rounded-md border border-slate-300 bg-white">
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => void handleSetQty(itemCode, Math.max(0, qty - factor))}
                            aria-label={`Kurangi ${product.itemName}`}
                            className="flex h-7 w-6 cursor-pointer items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:w-8"
                          >
                            <Minus size={13} />
                          </button>

                          <span className="flex h-7 min-w-9 items-center justify-center border-x border-slate-300 px-1.5 text-xs font-bold tabular-nums text-slate-900 sm:h-8 sm:px-2">
                            {displayQty.toLocaleString('id-ID', { maximumFractionDigits: 6 })}
                          </span>

                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => void handleSetQty(itemCode, qty + factor)}
                            aria-label={`Tambah ${product.itemName}`}
                            className="flex h-7 w-6 cursor-pointer items-center justify-center text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:w-8"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        {canConvert ? (
                          <select
                            value={unitMode}
                            disabled={disabled}
                            aria-label={`Satuan ${product.itemName}`}
                            onChange={(event) =>
                              void handleUnitChange(event.target.value as UnitMode)
                            }
                            className="h-7 cursor-pointer rounded-md border border-slate-300 bg-white px-1.5 text-[11px] font-semibold text-slate-700 outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:px-2 sm:text-xs"
                          >
                            <option value="sales">{salesUnit}</option>
                            <option value="purchase">{purchaseUnit}</option>
                          </select>
                        ) : (
                          <span className="text-xs text-slate-500">{salesUnit}</span>
                        )}
                      </div>

                      {unitMode === 'purchase' && (
                        <p className="text-[10px] text-slate-500">
                          Setara {qty.toLocaleString('id-ID', { maximumFractionDigits: 6 })}{' '}
                          {salesUnit}
                        </p>
                      )}
                    </div>

                    <div className="ml-auto shrink-0 text-right">
                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        {formatRupiah(subtotal)}
                      </span>

                      {hasVat && (
                        <p className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                          + PPN {vatRate}% ({formatRupiah(vatAmount)})
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pricing summary */}
          <div className="border-t border-border bg-slate-50 px-4 py-4">
            <div className="space-y-2 text-xs text-slate-600">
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

          {/* Optional notes */}
        </div>
      )}

      {onNotesChange && (
        <div className="space-y-2 border-t border-border px-4 py-3">
          <label htmlFor={notesId} className="block text-xs font-semibold text-slate-700">
            Catatan Pesanan
            <span className="ml-1 font-normal text-muted-foreground">(Opsional)</span>
          </label>

          <textarea
            id={notesId}
            value={notes}
            disabled={disabled}
            onChange={(event) => onNotesChange(event.target.value)}
            placeholder="Tambahkan catatan pesanan..."
            rows={2}
            className="w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none transition-colors placeholder:text-slate-400 focus:border-accent focus:ring-1 focus:ring-accent disabled:opacity-50"
          />
        </div>
      )}

      {/* Persistent action buttons */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => void onCancel()}
          disabled={disabled || (isEmpty && !isSavedDraft)}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border border-red-200 px-2 py-2 text-[11px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 sm:flex-row sm:text-xs"
        >
          <Trash2 size={16} className="shrink-0" />
          <span>{clearLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={disabled || isEmpty}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg border border-accent px-2 py-2 text-[11px] font-semibold text-accent hover:bg-accent/5 disabled:opacity-50 sm:flex-row sm:text-xs"
        >
          <Save size={16} className="shrink-0" />
          <span>Simpan Draft</span>
        </button>

        <button
          type="button"
          onClick={() => void onSubmit()}
          disabled={disabled || isEmpty}
          className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg bg-accent px-2 py-2 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:flex-row sm:text-xs"
        >
          <Send size={16} className="shrink-0" />
          <span>Kirim Order</span>
        </button>
      </div>

      {disabled && (
        <p role="status" className="mt-2 text-center text-[11px] text-muted-foreground">
          Memproses pesanan...
        </p>
      )}
    </section>
  )
}

export default OrderSummary
