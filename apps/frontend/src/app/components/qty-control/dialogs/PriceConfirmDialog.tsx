import { MessageSquare, X } from 'lucide-react'
import { formatRupiah } from '@/lib/formatCurrency'
import { PriceConfirmDialogProps } from '../types'
import { createPortal } from 'react-dom'

const PriceConfirmDialog = (props: PriceConfirmDialogProps) => {
  const { showPriceConfirm, closeDialog, product, hasPrice, handleAcceptPrice, handleOpenInquiry } =
    props
  if (!showPriceConfirm) return null

  return createPortal(
    <div
      className="fixed inset-0 z-10001 flex items-center justify-center bg-black/40 p-4"
      onClick={closeDialog}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`price-confirm-${product.itemCode}`}
        className="relative w-full max-w-sm rounded-2xl border border-border bg-background p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Tutup"
          onClick={closeDialog}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X size={16} />
        </button>

        <div className="pr-8">
          <h3 id={`price-confirm-${product.itemCode}`} className="text-base font-semibold">
            {hasPrice ? 'Konfirmasi Harga' : 'Hubungi Sales'}
          </h3>

          <p className="mt-1 text-sm font-medium">{product.itemName}</p>
          {product.priceIncreased &&
            product.priceIncreasePercent != null &&
            product.priceIncreasePercent > 0 && (
              <p className="mt-1 text-xs font-medium text-amber-600">
                Harga naik {product.priceIncreasePercent.toFixed(2)}%
              </p>
            )}
        </div>

        {hasPrice ? (
          <>
            <div className="mt-4 rounded-xl bg-secondary/50 p-4">
              <div className="text-xs text-muted-foreground">Harga saat ini</div>

              <div className="mt-1 text-lg font-bold">{formatRupiah(product.finalPrice)}</div>

              <div className="mt-1 text-xs text-muted-foreground">
                Anda dapat menggunakan harga price list di atas atau menghubungi sales untuk
                mendapatkan penawaran harga khusus
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAcceptPrice}
                className="w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-foreground transition-transform active:scale-[0.99]"
              >
                Setuju & Tambah ke Keranjang
              </button>

              <button
                type="button"
                onClick={handleOpenInquiry}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-secondary active:scale-[0.99]"
              >
                <MessageSquare size={16} />
                Kirim Inquiry ke Sales
              </button>
            </div>
          </>
        ) : (
          <div className="mt-4 rounded-xl bg-secondary/50 p-4">
            <p className="text-sm text-muted-foreground">
              Harga untuk produk ini belum tersedia. Hubungi sales untuk mendapatkan informasi
              harga.
            </p>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

export default PriceConfirmDialog
