import { memo } from 'react'
import { ShoppingCart } from 'lucide-react'
import type { Product } from '@repo/shared'
import { QtyControl } from '@components'
import { formatRupiah } from '@/lib/formatCurrency'

type SalesProductRowProps = {
  product: Product
  qty: number
  cardcode?: string
  onAdd: (product: Product, qty: number, discountOverride?: number) => void
  onQtyChange: (itemCode: string, qty: number) => void
  onRemove: (itemCode: string) => void
  onDialogClose: () => void
}

const formatLastPurchaseDate = (date?: Date | string | null) => {
  if (!date) return null

  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return null

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Makassar',
  }).format(parsedDate)
}

export const SalesProductRow = memo(
  ({
    product,
    qty,
    cardcode,
    onAdd,
    onQtyChange,
    onRemove,
    onDialogClose,
  }: SalesProductRowProps) => {
    const existing = qty > 0

    const currentPrice = product.price
    const discountPercent = Number(product.discountApplied ?? 0)
    const vatRate = Number(product.vatRate ?? 0)

    const hasPrice =
      typeof currentPrice === 'number' && Number.isFinite(currentPrice) && currentPrice > 0

    const discounted = discountPercent > 0 && discountPercent < 100

    const basePrice = hasPrice
      ? discounted
        ? currentPrice / (1 - discountPercent / 100)
        : currentPrice
      : null

    const lastInvoicePrice = product.lastInvoicePrice

    const showLastInvoicePrice =
      hasPrice &&
      lastInvoicePrice != null &&
      lastInvoicePrice > 0 &&
      Math.round(lastInvoicePrice) !== Math.round(currentPrice)

    return (
      <div
        className={`border-b border-slate-100 px-4 py-3 last:border-b-0 ${
          existing ? 'bg-slate-50' : 'bg-white'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold leading-snug text-slate-800">
              {product.itemName}
            </p>

            {product.lastInvoiceDate && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Terakhir dibeli: {formatLastPurchaseDate(product.lastInvoiceDate)}
              </p>
            )}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            {basePrice !== null ? (
              <>
                <p
                  className={`text-sm font-bold tabular-nums text-slate-900 ${
                    discounted ? 'line-through' : ''
                  }`}
                >
                  {formatRupiah(basePrice)}
                  {product.salesUnit ? ` / ${product.salesUnit}` : ''}
                </p>

                {discounted && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatRupiah(currentPrice)}
                      {product.salesUnit ? ` / ${product.salesUnit}` : ''}
                    </span>

                    <span className="text-[11px] font-medium text-green-600">
                      -{discountPercent}%
                    </span>
                  </div>
                )}

                {showLastInvoicePrice && (
                  <p className="mt-0.5 text-[11px] font-medium text-slate-700">
                    Harga terakhir: {formatRupiah(lastInvoicePrice)}
                    {product.salesUnit ? ` / ${product.salesUnit}` : ''}
                  </p>
                )}

                {vatRate > 0 && (
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    Belum termasuk PPN {vatRate}%
                  </p>
                )}
                {existing && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                    <ShoppingCart size={12} className="shrink-0" />
                    <span>
                      {qty.toLocaleString('id-ID')} {product.salesUnit || 'unit'} dalam keranjang
                    </span>
                  </div>
                )}
              </>
            ) : (
              <span className="text-xs text-muted-foreground">Harga belum tersedia</span>
            )}
          </div>

          <QtyControl
            product={product}
            cardcode={cardcode}
            listMode
            qty={qty}
            onAdd={(pricedProduct, amount, discountOverride) =>
              onAdd(pricedProduct, amount ?? 1, discountOverride)
            }
            onQtyChange={(itemCode, amount) => onQtyChange(String(itemCode), amount)}
            onIncrease={(p) => onQtyChange(String(p.itemCode), qty + 1)}
            onDecrease={(p) => {
              if (qty <= 1) {
                onRemove(String(p.itemCode))
              } else {
                onQtyChange(String(p.itemCode), qty - 1)
              }
            }}
            onRemove={(itemCode) => onRemove(String(itemCode))}
            onDialogClose={onDialogClose}
          />
        </div>
      </div>
    )
  },
)

SalesProductRow.displayName = 'SalesProductRow'
