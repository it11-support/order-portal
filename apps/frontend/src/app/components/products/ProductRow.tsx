import type { Product } from '@repo/shared'
import { QtyControl } from '../qty-control/QtyControl'
import { formatRupiah } from '@/lib/formatCurrency'

type ProductRowProps = {
  product: Product
  onContactSales?: (product: Product) => void
}

type ProductPriceInfo = Product & {
  currentPrice?: number | null
  lastInvoicePrice?: number | null
  lastInvoiceBasePrice?: number | null
  lastInvoiceDate?: string | Date | null
  priceIncreasePercent?: number | null
  priceIncreased?: boolean
}

const ProductRow = ({ product, onContactSales }: ProductRowProps) => {
  const priceInfo = product as ProductPriceInfo

  const currentPrice = priceInfo.currentPrice ?? product.price
  const oldPrice = priceInfo.lastInvoiceBasePrice

  const hasPrice =
    typeof currentPrice === 'number' && Number.isFinite(currentPrice) && currentPrice > 0

  const increased =
    priceInfo.priceIncreased === true &&
    oldPrice != null &&
    currentPrice != null &&
    oldPrice > 0 &&
    currentPrice > oldPrice

  const lastInvoicePrice = priceInfo.lastInvoicePrice
  const discountPercent = Number(priceInfo.discountApplied ?? 0)

  const discounted = !increased && hasPrice && discountPercent > 0 && discountPercent < 100

  const basePrice = hasPrice
    ? discounted
      ? currentPrice / (1 - discountPercent / 100)
      : currentPrice
    : null

  const showLastInvoicePrice =
    hasPrice &&
    lastInvoicePrice != null &&
    lastInvoicePrice > 0 &&
    Math.round(lastInvoicePrice) !== Math.round(currentPrice)

  const vatRate = Number(product.vatRate ?? 0)

  const lastInvoiceDate = priceInfo.lastInvoiceDate ? new Date(priceInfo.lastInvoiceDate) : null

  const formattedLastInvoiceDate =
    lastInvoiceDate && !Number.isNaN(lastInvoiceDate.getTime())
      ? new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          timeZone: 'Asia/Makassar',
        }).format(lastInvoiceDate)
      : null

  const increasePercent = increased ? ((currentPrice - oldPrice) / oldPrice) * 100 : null

  return (
    <div className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-foreground">{product.itemName}</p>

        {hasPrice && (
          <div className="mt-1">
            {increased && oldPrice != null && (
              <p className="text-xs text-muted-foreground line-through">{formatRupiah(oldPrice)}</p>
            )}

            {basePrice !== null && (
              <p
                className={`text-xs font-semibold text-muted-foreground ${
                  discounted ? 'line-through' : ''
                }`}
              >
                {formatRupiah(basePrice)}
                {product.salesUnit ? ` / ${product.salesUnit}` : ''}
              </p>
            )}

            {discounted && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  {formatRupiah(currentPrice)}
                  {product.salesUnit ? ` / ${product.salesUnit}` : ''}
                </span>

                <span className="text-[10px] font-medium text-green-600">
                  -{Number(discountPercent.toFixed(2))}%
                </span>
              </div>
            )}

            {increased && increasePercent !== null && (
              <span className="text-xs font-medium text-destructive">
                +{increasePercent.toFixed(2)}%
              </span>
            )}

            {showLastInvoicePrice && (
              <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
                Harga terakhir: {formatRupiah(lastInvoicePrice)}
                {product.salesUnit ? ` / ${product.salesUnit}` : ''}
              </p>
            )}

            {vatRate > 0 && (
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                Belum termasuk PPN {vatRate}%
              </p>
            )}

            {formattedLastInvoiceDate && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Terakhir dibeli: {formattedLastInvoiceDate}
              </p>
            )}
          </div>
        )}
      </div>

      <QtyControl product={product} onContactSales={onContactSales} listMode />
    </div>
  )
}

export default ProductRow
