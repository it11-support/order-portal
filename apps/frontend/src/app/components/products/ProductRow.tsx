import type { Product } from '@repo/shared'
import { QtyControl } from '../qty-control/QtyControl'
import { formatRupiah } from '@/lib/formatCurrency'
import { useAuth, useCart } from '@/app/contexts'
import { ShoppingCart } from 'lucide-react'
import FavoriteButton from './FavoriteButton'
import { useFavoriteProduct } from './hooks/useFavoriteProduct'

type ProductRowProps = {
  product: Product
  onContactSales?: (product: Product) => void
  showFavorite?: boolean
}

type ProductPriceInfo = Product & {
  currentPrice?: number | null
  lastInvoicePrice?: number | null
  lastInvoiceBasePrice?: number | null
  lastInvoiceDate?: string | Date | null
  priceIncreased?: boolean
}

const ProductRow = ({ product, onContactSales, showFavorite = true }: ProductRowProps) => {
  const { getQty } = useCart()
  const { isCustomer } = useAuth()

  const { toggleFavorite, isUpdating, error: favoriteError } = useFavoriteProduct()

  const qty = getQty(product.itemCode)
  const existing = qty > 0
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

  const discountPercent = Number(priceInfo.discountApplied ?? 0)

  const discounted = !increased && hasPrice && discountPercent > 0 && discountPercent < 100

  const lastInvoicePrice = priceInfo.lastInvoicePrice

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

  return (
    <div className="flex items-stretch gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-foreground">{product.itemName}</p>

        {hasPrice && (
          <div className="mt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                {formatRupiah(currentPrice)}
                {product.salesUnit ? ` / ${product.salesUnit}` : ''}
              </span>

              {discounted && (
                <span className="text-[10px] font-medium text-green-600">
                  -{Number(discountPercent.toFixed(2))}%
                </span>
              )}
            </div>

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
            {existing && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
                <ShoppingCart size={12} className="shrink-0" />

                <span>
                  {qty.toLocaleString('id-ID')} {product.salesUnit || 'unit'} dalam keranjang
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        {isCustomer && showFavorite && (
          <FavoriteButton
            isFavorite={product.isFavorite ?? false}
            isLoading={isUpdating}
            onToggle={() => void toggleFavorite(product)}
          />
        )}

        <div className="flex flex-1 items-center">
          <QtyControl product={product} onContactSales={onContactSales} listMode />
        </div>

        {favoriteError && (
          <span role="alert" className="text-[10px] text-red-500">
            {favoriteError}
          </span>
        )}
      </div>
    </div>
  )
}

export default ProductRow
