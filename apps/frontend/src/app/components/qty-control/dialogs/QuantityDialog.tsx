import { Minus, Pencil, Plus, RotateCcwIcon, X, XCircle } from 'lucide-react'
import { formatRupiah } from '@/lib/formatCurrency'
import { QuantityDialogProps } from '../types'
import { createPortal } from 'react-dom'

const QuantityDialog = (props: QuantityDialogProps) => {
  const {
    showQtyDialog,
    closeDialog,
    product,
    handleConfirmQty,
    validConvertedQty,
    disabled,
    sapChecking,
    stockChecked,
    priceChecked,
    sapPrice,
    qty,
    dialogUnitRef,
    selectedUnit,
    salesUnit,
    handleDialogUnitChange,
    canConvert,
    purchaseUnit,
    handleDialogQtyChange,
    dialogQty,
    purchasePackSize,
    decreaseDialogQty,
    increaseDialogQty,
    dialogQuantity,
    convertedQty,
    sapCheckError,
    canEditDiscount,
    showDiscountEditor,
    discountInputMode,
    discountInput,
    effectiveDiscount,
    basePrice,
    finalPrice,
    validDiscount,
    handleDiscountModeChange,
    handleDiscountInputChange,
    handleOpenDiscount,
    handleCancelDiscount,
    handleApplyDiscount,
    handleResetDiscount,
  } = props

  if (!showQtyDialog) return null

  const cannotConfirm =
    showDiscountEditor ||
    !validDiscount ||
    !validConvertedQty ||
    disabled ||
    sapChecking ||
    !stockChecked ||
    !priceChecked ||
    sapPrice === null

  const discountPercent = Number(product.discountApplied ?? 0)

  const vatRate = Number(product.vatRate ?? 0)

  const grossSubtotal = validConvertedQty && basePrice !== null ? convertedQty * basePrice : 0

  const subtotal = validConvertedQty && finalPrice !== null ? convertedQty * finalPrice : 0

  const discountAmount = grossSubtotal - subtotal

  const vatAmount = subtotal * (vatRate / 100)

  const total = subtotal + vatAmount

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4"
      onClick={closeDialog}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`add-cart-${product.itemCode}`}
        className="w-full max-w-sm rounded-2xl border border-border bg-background p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (cannotConfirm) return
          if (event.key !== 'Enter') return
          event.preventDefault()
          event.stopPropagation()
          handleConfirmQty()
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 id={`add-cart-${product.itemCode}`} className="font-bold text-foreground">
            Tambah ke Keranjang
          </h3>

          <button type="button" aria-label="Tutup" onClick={closeDialog}>
            <X size={18} />
          </button>
        </div>

        <p className="mt-4 text-sm font-semibold text-foreground">{product.itemName}</p>

        <div className="mt-1 text-sm text-muted-foreground">
          {sapChecking ? (
            'Memeriksa harga ...'
          ) : basePrice !== null ? (
            <>
              <div className="mt-1 text-sm text-muted-foreground">
                <div className="flex items-center justify-between gap-2">
                  <p>
                    {formatRupiah(basePrice)}
                    {product.salesUnit ? ` / ${product.salesUnit}` : ''}
                  </p>

                  {canEditDiscount && (
                    <button
                      type="button"
                      onClick={showDiscountEditor ? handleCancelDiscount : handleOpenDiscount}
                      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium leading-none ${
                        showDiscountEditor ? 'text-red-500' : 'text-primary'
                      }`}
                    >
                      {showDiscountEditor ? (
                        <XCircle size={14} className="shrink-0" />
                      ) : (
                        <Pencil size={12} className="shrink-0" />
                      )}

                      <span>{showDiscountEditor ? 'Batal' : 'Ubah Harga'}</span>
                    </button>
                  )}
                </div>

                {Number(product.vatRate ?? 0) > 0 && (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Belum termasuk PPN {Number(product.vatRate)}%
                  </p>
                )}
              </div>
            </>
          ) : (
            'Harga SAP belum tersedia'
          )}
        </div>
        {qty > 0 && <p className="mt-2 text-xs text-muted-foreground">Sudah di keranjang: {qty}</p>}

        <div className="mt-5 grid grid-cols-[1fr_1fr] gap-3">
          <div>
            <label
              htmlFor={`unit-dialog-${product.itemCode}`}
              className="block text-sm font-medium"
            >
              Satuan
            </label>

            <select
              ref={dialogUnitRef}
              id={`unit-dialog-${product.itemCode}`}
              value={selectedUnit}
              onChange={(event) => handleDialogUnitChange(event.target.value)}
              className="mt-2 h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
            >
              <option value="salesUnit">{salesUnit}</option>

              {canConvert && (
                <option value="purchaseUnit">
                  {purchaseUnit} ({purchasePackSize} {salesUnit})
                </option>
              )}
            </select>
          </div>

          <div>
            <label htmlFor={`qty-dialog-${product.itemCode}`} className="block text-sm font-medium">
              Qty
            </label>

            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border"
                onClick={decreaseDialogQty}
              >
                <Minus size={16} />
              </button>

              <input
                id={`qty-dialog-${product.itemCode}`}
                type="text"
                inputMode="numeric"
                value={dialogQty}
                onChange={(event) => handleDialogQtyChange(event.target.value)}
                className="h-9 w-full min-w-0 rounded-lg border border-border bg-background px-2 text-center text-sm font-semibold"
              />

              <button
                type="button"
                aria-label="Tambah jumlah"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border"
                onClick={increaseDialogQty}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </div>

        {validConvertedQty && selectedUnit === 'purchaseUnit' && (
          <div className="mt-3 rounded-lg bg-secondary/50 p-3 text-sm">
            <span className="text-muted-foreground">Konversi:</span>

            <span className="ml-2 font-semibold">
              {dialogQuantity} {purchaseUnit}
              {' = '}
              {convertedQty} {salesUnit}
            </span>
          </div>
        )}

        {canEditDiscount && showDiscountEditor && basePrice !== null && basePrice > 0 && (
          <div className="mt-4 space-y-3 rounded-xl border border-border p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Diskon</span>

              <button
                type="button"
                onClick={handleResetDiscount}
                disabled={discountInput === ''}
                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-40"
              >
                <RotateCcwIcon size={12} className="shrink-0" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Diskon existing</span>

              <span className="font-medium">{discountPercent}%</span>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-secondary p-1">
              <button
                type="button"
                onClick={() => handleDiscountModeChange('percent')}
                className={`rounded-md py-2 text-xs font-medium ${
                  discountInputMode === 'percent'
                    ? 'bg-background shadow-sm'
                    : 'text-muted-foreground'
                }`}
              >
                Diskon (%)
              </button>

              <button
                type="button"
                onClick={() => handleDiscountModeChange('finalPrice')}
                className={`rounded-md py-2 text-xs font-medium ${
                  discountInputMode === 'finalPrice'
                    ? 'bg-background shadow-sm'
                    : 'text-muted-foreground'
                }`}
              >
                Final Price
              </button>
            </div>

            <div className="relative">
              {discountInputMode === 'finalPrice' && (
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                  Rp
                </span>
              )}

              <input
                type="text"
                inputMode="decimal"
                value={
                  discountInputMode === 'finalPrice' && discountInput !== ''
                    ? Number(discountInput).toLocaleString('id-ID', {
                        maximumFractionDigits: 2,
                      })
                    : discountInput
                }
                placeholder={
                  discountInputMode === 'percent'
                    ? String(discountPercent)
                    : sapPrice !== null
                      ? sapPrice.toLocaleString('id-ID')
                      : ''
                }
                onChange={(event) => {
                  const value = event.target.value

                  handleDiscountInputChange(
                    discountInputMode === 'finalPrice'
                      ? value.replace(/\./g, '').replace(',', '.')
                      : value,
                  )
                }}
                className={`h-10 w-full rounded-lg border bg-background text-sm ${
                  discountInputMode === 'finalPrice' ? 'pl-9 pr-3' : 'pl-3 pr-10'
                } ${validDiscount ? 'border-border' : 'border-red-500'}`}
              />

              {discountInputMode === 'percent' && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  %
                </span>
              )}
            </div>

            {!validDiscount && (
              <p className="text-xs text-red-500">Nilai diskon atau harga tidak valid.</p>
            )}

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Discount Applied</span>

              <span className="font-semibold">{Number(effectiveDiscount.toFixed(6))}%</span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-2">
              <span className="text-xs text-muted-foreground">Final Price / {salesUnit}</span>

              <span className="text-sm font-bold">{formatRupiah(finalPrice ?? 0)}</span>
            </div>
            <button
              type="button"
              disabled={!validDiscount}
              onClick={handleApplyDiscount}
              className="w-full rounded-lg bg-accent py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50"
            >
              Terapkan
            </button>
          </div>
        )}

        <div className="mt-3 text-xs text-muted-foreground" role="status">
          {sapChecking
            ? 'Memeriksa harga dan stok SAP...'
            : sapCheckError ||
              (stockChecked
                ? priceChecked
                  ? 'Harga dan stok telah diverifikasi.'
                  : 'Stok telah diperiksa. Harga SAP belum diverifikasi.'
                : 'Stok belum berhasil diperiksa.')}
        </div>

        <div className="mt-5 space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>

            <span className="font-medium">{formatRupiah(grossSubtotal)}</span>
          </div>

          {effectiveDiscount !== 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Diskon ({Number(effectiveDiscount.toFixed(4))}%)
              </span>

              <span
                className={
                  discountAmount > 0 ? 'font-medium text-emerald-600' : 'font-medium text-amber-600'
                }
              >
                {discountAmount > 0 ? '-' : '+'}
                {formatRupiah(Math.abs(discountAmount))}
              </span>
            </div>
          )}

          {vatRate > 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">PPN ({vatRate}%)</span>
              <span className="font-medium">{formatRupiah(vatAmount)}</span>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm font-semibold">Total</span>
            <span className="text-base font-bold">{formatRupiah(total)}</span>
          </div>
        </div>

        <button
          type="button"
          disabled={cannotConfirm}
          onClick={handleConfirmQty}
          className="mt-5 w-full rounded-xl bg-accent py-3 font-semibold text-accent-foreground disabled:opacity-50"
        >
          Tambah ke Keranjang
        </button>
      </div>
    </div>,
    document.body,
  )
}

export default QuantityDialog
