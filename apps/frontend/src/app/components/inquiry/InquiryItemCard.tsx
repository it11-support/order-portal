import { formatRupiah } from '@/lib/formatCurrency'
import type { InquiryItem } from '@repo/shared'
import { Package } from 'lucide-react'

type Props = {
  item: InquiryItem
}

export const InquiryItemCard = ({ item }: Props) => {
  return (
    <div className="rounded-xl border border-border bg-white p-3.5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <Package size={20} className="text-muted-foreground" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{item.itemCode}</p>

          <p className="mt-0.5 text-sm font-semibold">{item.itemName}</p>

          {item.quantity != null && (
            <p className="mt-1 text-xs text-muted-foreground">
              Qty: {item.quantity.toLocaleString('id-ID')} {item.unit}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg bg-secondary/50 p-3">
        <div>
          <p className="text-xs text-muted-foreground">Harga saat inquiry</p>

          <p className="mt-1 text-sm font-semibold">
            {item.currentPrice != null ? formatRupiah(item.currentPrice) : '—'}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Harga diminta</p>

          <p className="mt-1 text-sm font-semibold text-accent">
            {item.requestedPrice != null ? formatRupiah(item.requestedPrice) : '—'}
          </p>
        </div>

        {item.offeredPrice != null && (
          <div className="col-span-2 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">Penawaran sales</p>

            <p className="mt-1 text-base font-bold text-emerald-600">
              {formatRupiah(item.offeredPrice)}

              {item.unit && <span className="ml-1 text-xs font-normal">/ {item.unit}</span>}
            </p>
          </div>
        )}
      </div>

      {item.notes && (
        <p className="mt-3 whitespace-pre-wrap text-xs text-muted-foreground">{item.notes}</p>
      )}
    </div>
  )
}
