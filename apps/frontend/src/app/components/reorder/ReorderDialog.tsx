import { useEffect, useId, useRef, useState } from 'react'
import { AlertCircle, Minus, Plus, Repeat, ShoppingCart, X } from 'lucide-react'

import { Loader } from '@components'
import { formatRupiah } from '@/lib/formatCurrency'

import type { ReorderItem, UnavailableReorderItem } from '@repo/shared'

type UnitMode = 'sales' | 'purchase'

type ReorderDialogProps = {
  visible: boolean
  items: ReorderItem[]
  unavailableItems: UnavailableReorderItem[]
  isLoading?: boolean
  isSubmitting?: boolean
  error?: string | null
  onClose: () => void
  onConfirm: (items: ReorderItem[]) => void
}

type ReorderSelectionProps = {
  items: ReorderItem[]
  isSubmitting: boolean
  onConfirm: (items: ReorderItem[]) => void
}

const getUnitConversion = (product: ReorderItem['product']) => {
  const salesUnit = product.salesUnit || 'PCS'
  const purchaseUnit = product.purchaseUnit
  const purchasePackSize = Number(product.purchasePackSize ?? 1)

  const canConvert =
    Boolean(purchaseUnit) &&
    purchaseUnit !== salesUnit &&
    Number.isFinite(purchasePackSize) &&
    purchasePackSize > 0

  return {
    salesUnit,
    purchaseUnit,
    ratio: canConvert ? purchasePackSize : 1,
    canConvert,
  }
}

const getUnitFactor = (product: ReorderItem['product'], unitMode: UnitMode) => {
  const conversion = getUnitConversion(product)

  return unitMode === 'purchase' && conversion.canConvert ? conversion.ratio : 1
}

const canUsePurchaseUnit = (product: ReorderItem['product'], qty: number): boolean => {
  const { canConvert, ratio } = getUnitConversion(product)

  return canConvert && Number.isFinite(qty) && qty > 0 && Number.isInteger(qty / ratio)
}

const getDiscount = (product: ReorderItem['product']) => {
  const discount = Number(product.discountApplied ?? 0)

  return Number.isFinite(discount) && discount > 0 && discount < 100 ? discount : 0
}

const getVatRate = (product: ReorderItem['product']) => {
  const vatRate = Number(product.vatRate ?? 0)

  return Number.isFinite(vatRate) && vatRate > 0 ? vatRate : 0
}

const getLinePricing = (
  product: ReorderItem['product'],
  qty: number,
) => {
  const rawPrice = Number(product.price ?? 0)

  const unitPrice =
    Number.isFinite(rawPrice) && rawPrice > 0
      ? rawPrice
      : 0

  const quantity =
    Number.isFinite(qty) && qty > 0
      ? qty
      : 0

  const discountPercent = getDiscount(product)
  const vatRate = getVatRate(product)

  const discountFactor = 1 - discountPercent / 100

  // Harga dasar sebelum diskon
  const price = unitPrice / discountFactor

  const subtotal = price * quantity

  // product.price sudah termasuk diskon
  const netSubtotal = unitPrice * quantity

  const discount = subtotal - netSubtotal

  const vat = netSubtotal * (vatRate / 100)

  const total = netSubtotal + vat

  return {
    quantity,
    price,
    unitPrice,
    discountPercent,
    vatRate,
    subtotal,
    discount,
    netSubtotal,
    vat,
    total,
  }
}

const ReorderSelection = ({ items, isSubmitting, onConfirm }: ReorderSelectionProps) => {
  const [rows, setRows] = useState(() =>
    items.map((item) => {
      const usePurchase = canUsePurchaseUnit(item.product, item.qty)

      const unitMode: UnitMode = usePurchase ? 'purchase' : 'sales'

      const factor = getUnitFactor(item.product, unitMode)

      return {
        ...item,
        selected: true,
        unitMode,
        qtyInput: String(item.qty / factor),
      }
    }),
  )

  const changeUnit = (index: number, unitMode: UnitMode) => {
    setRows((current) =>
      current.map((row, i) => {
        if (i !== index || row.unitMode === unitMode) {
          return row
        }

        const factor = getUnitFactor(row.product, unitMode)

        const displayQty =
          unitMode === 'purchase' ? Math.max(1, Math.round(row.qty / factor)) : row.qty

        return {
          ...row,
          unitMode,
          qtyInput: String(displayQty),
          qty: displayQty * factor,
        }
      }),
    )
  }
  const selectedRows = rows.filter((row) => row.selected)

  const allSelected = rows.length > 0 && rows.every((row) => row.selected)

  const hasInvalidQty = selectedRows.some((row) => !Number.isFinite(row.qty) || row.qty <= 0)

  const totals = selectedRows.reduce(
    (result, row) => {
      const pricing = getLinePricing(row.product, row.qty)

      return {
        qty: result.qty + pricing.quantity,
        subtotal: result.subtotal + pricing.subtotal,
        discount: result.discount + pricing.discount,
        vat: result.vat + pricing.vat,
        total: result.total + pricing.total,
      }
    },
    {
      qty: 0,
      subtotal: 0,
      discount: 0,
      vat: 0,
      total: 0,
    },
  )

  const toggleAll = () => {
    setRows((current) =>
      current.map((row) => ({
        ...row,
        selected: !allSelected,
      })),
    )
  }

  const toggleItem = (index: number) => {
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, selected: !row.selected } : row)),
    )
  }

  const updateQty = (index: number, value: string) => {
    setRows((current) =>
      current.map((row, i) => {
        if (i !== index) return row

        const factor = getUnitFactor(row.product, row.unitMode)

        return {
          ...row,
          qtyInput: value,
          qty: Number(value) * factor,
        }
      }),
    )
  }

  const changeQty = (index: number, delta: number) => {
    setRows((current) =>
      current.map((row, i) => {
        if (i !== index) return row

        const factor = getUnitFactor(row.product, row.unitMode)

        const displayQty = Math.max(1, (Number(row.qtyInput) || 0) + delta)

        return {
          ...row,
          qtyInput: String(displayQty),
          qty: displayQty * factor,
        }
      }),
    )
  }

  const handleConfirm = () => {
    if (!selectedRows.length || hasInvalidQty) return

    onConfirm(
      selectedRows.map((row) => ({
        product: row.product,
        qty: row.qty,
      })),
    )
  }

  if (!rows.length) {
    return (
      <div className="py-6 text-center">
        <ShoppingCart size={26} className="mx-auto mb-3 text-muted-foreground" />

        <p className="text-sm font-semibold">Tidak ada produk yang dapat dipesan ulang</p>
      </div>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            disabled={isSubmitting}
            className="h-4 w-4 cursor-pointer accent-primary"
          />
          Pilih semua
        </label>

        <span className="text-xs text-muted-foreground">{selectedRows.length} produk dipilih</span>
      </div>

      <div className="divide-y divide-border">
        {rows.map((row, index) => {
          const pricing = getLinePricing(row.product, row.qty)

          return (
            <div
              key={`${row.product.itemCode}-${index}`}
              className={`flex items-start gap-3 py-4 ${row.selected ? '' : 'opacity-50'}`}
            >
              <input
                type="checkbox"
                checked={row.selected}
                disabled={isSubmitting}
                onChange={() => toggleItem(index)}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-primary"
                aria-label={`Pilih ${row.product.itemName}`}
              />

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-snug">{row.product.itemName}</p>

                <div className="mt-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {formatRupiah(pricing.unitPrice)}
                      {row.product.salesUnit ? ` / ${row.product.salesUnit}` : ''}
                    </span>

                    {pricing.discountPercent > 0 && (
                      <span className="text-[10px] font-medium text-green-600">
                        -{Number(pricing.discountPercent.toFixed(2))}%
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <div className="inline-flex shrink-0 items-center overflow-hidden rounded-md border border-border">
                    <button
                      type="button"
                      aria-label="Kurangi kuantitas"
                      disabled={!row.selected || isSubmitting || Number(row.qtyInput) <= 1}
                      onClick={() => changeQty(index, -1)}
                      className="flex h-7 w-6 cursor-pointer items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
                    >
                      <Minus size={13} />
                    </button>

                    <input
                      type="number"
                      step="any"
                      min="0.000001"
                      inputMode="decimal"
                      value={row.qtyInput}
                      disabled={!row.selected || isSubmitting}
                      onChange={(event) => updateQty(index, event.target.value)}
                      aria-label={`Kuantitas ${row.product.itemName}`}
                      className="h-7 w-12 min-w-0 border-x border-border bg-white px-0.5 text-center text-xs font-semibold tabular-nums outline-none sm:h-8 sm:w-16 sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />

                    <button
                      type="button"
                      aria-label="Tambah kuantitas"
                      disabled={!row.selected || isSubmitting}
                      onClick={() => changeQty(index, 1)}
                      className="flex h-7 w-6 cursor-pointer items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  {getUnitConversion(row.product).canConvert ? (
                    <select
                      value={row.unitMode}
                      disabled={!row.selected || isSubmitting}
                      onChange={(event) => changeUnit(index, event.target.value as UnitMode)}
                      className="h-8 cursor-pointer rounded-lg border border-border bg-white px-2 text-xs font-semibold outline-none disabled:opacity-50"
                    >
                      <option value="sales">{row.product.salesUnit}</option>

                      <option value="purchase">{row.product.purchaseUnit}</option>
                    </select>
                  ) : (
                    <span className="text-xs text-muted-foreground">{row.product.salesUnit}</span>
                  )}
                  {row.unitMode === 'purchase' && (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Setara {row.qty.toLocaleString('id-ID')} {row.product.salesUnit}
                    </p>
                  )}

                  <div className="ml-auto text-right">
                    <p className="text-xs font-semibold tabular-nums">
                      {formatRupiah(pricing.netSubtotal)}
                    </p>

                    {pricing.vatRate > 0 && (
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        + PPN {pricing.vatRate}% ({formatRupiah(pricing.vat)})
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="space-y-2 rounded-xl bg-secondary/30 p-3">
          <div className="flex justify-between gap-3 text-xs">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="tabular-nums">{formatRupiah(totals.subtotal)}</span>
          </div>

          {totals.discount > 0 && (
            <div className="flex justify-between gap-3 text-xs">
              <span className="text-muted-foreground">Diskon</span>
              <span className="font-medium tabular-nums text-emerald-600">
                -{formatRupiah(totals.discount)}
              </span>
            </div>
          )}

          {totals.vat > 0 && (
            <div className="flex justify-between gap-3 text-xs">
              <span className="text-muted-foreground">PPN</span>
              <span className="tabular-nums">{formatRupiah(totals.vat)}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <span className="text-sm font-semibold">Total pesanan</span>
            <span className="text-lg font-bold tabular-nums">{formatRupiah(totals.total)}</span>
          </div>
        </div>

        {hasInvalidQty && (
          <p role="alert" className="text-xs text-red-500">
            Kuantitas produk harus lebih besar dari nol.
          </p>
        )}

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!selectedRows.length || hasInvalidQty || isSubmitting}
          className="mx-auto flex w-fit cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingCart size={15} />

          {isSubmitting ? 'Memproses...' : `Tambahkan ke Keranjang (${selectedRows.length})`}
        </button>
      </div>
    </>
  )
}

const ReorderDialog = ({
  visible,
  items,
  unavailableItems,
  isLoading = false,
  isSubmitting = false,
  error,
  onClose,
  onConfirm,
}: ReorderDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current

    if (!visible || !dialog) return

    if (!dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog.open) dialog.close()
    }
  }, [visible])

  if (!visible) return null

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()

        if (!isSubmitting) onClose()
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[92vw] max-w-xl overflow-hidden rounded-2xl border border-border bg-white p-0 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-start gap-3">
            <Repeat size={20} className="mt-0.5 shrink-0 text-primary" />

            <div>
              <h2 id={titleId} className="text-base font-bold">
                Pesan Lagi
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Pilih produk dan sesuaikan kuantitas dengan kebutuhan Anda.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Tutup"
            disabled={isSubmitting}
            onClick={onClose}
            className="cursor-pointer rounded-full p-1.5 text-muted-foreground hover:bg-secondary disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto p-5">
          {isLoading ? (
            <Loader label="Menyiapkan pesanan ulang..." className="py-8" />
          ) : error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-600"
            >
              <AlertCircle size={17} className="shrink-0" />
              {error}
            </div>
          ) : (
            <>
              {unavailableItems.length > 0 && (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                    <AlertCircle size={16} />
                    {unavailableItems.length} produk tidak tersedia
                  </div>

                  {unavailableItems.map((item, index) => (
                    <div key={`${item.itemCode}-${index}`} className="text-xs">
                      <p className="font-semibold text-amber-900">{item.itemName}</p>

                      <p className="mt-0.5 text-amber-700">{item.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              <ReorderSelection items={items} isSubmitting={isSubmitting} onConfirm={onConfirm} />
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

export default ReorderDialog
