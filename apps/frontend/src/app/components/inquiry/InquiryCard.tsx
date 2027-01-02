import { ChevronRight, MessageSquare, Package, UserRound } from 'lucide-react'

import type { Inquiry } from '@repo/shared'
import {  fmtDate } from '@lib'
import { InquiryStatusBadge } from './InquiryStatusBadge'
import { formatRupiah } from '@/lib/formatCurrency'

type Props = {
  inquiry: Inquiry
  isCustomer: boolean
  onClick: () => void
}

export const InquiryCard = ({ inquiry, isCustomer, onClick }: Props) => {
  const firstItem = inquiry.items[0]
  const remainingItems = inquiry.items.length - 1

  return (
    <button
      type="button"
      onClick={onClick}
      className="
        w-full rounded-xl border border-border
        bg-white p-4 text-left
        transition-colors hover:border-accent/50
        active:bg-secondary/50
      "
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{inquiry.inquiryNumber}</p>

          <p className="mt-1 text-[11px] text-muted-foreground">{fmtDate(inquiry.createdAt)}</p>
        </div>

        <InquiryStatusBadge status={inquiry.status} />
      </div>

      {/* Customer */}
      {!isCustomer && (
        <div className="mt-3">
          <p className="text-sm font-semibold">{inquiry.customerName}</p>

          <p className="text-xs text-muted-foreground">{inquiry.cardCode}</p>
        </div>
      )}

      {/* Product */}
      {firstItem && (
        <div className="mt-3 flex items-start gap-2.5 rounded-lg bg-secondary/50 p-3">
          <Package size={17} className="mt-0.5 shrink-0 text-muted-foreground" />

          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{firstItem.itemCode}</p>

            <p className="mt-0.5 text-sm font-medium">{firstItem.itemName}</p>

            {firstItem.requestedPrice != null && (
              <div className="mt-1 text-xs">
                <span className="text-muted-foreground">Harga diminta:</span>

                <span className="ml-1 font-semibold text-accent">
                  {formatRupiah(firstItem.requestedPrice)}
                  {firstItem.unit && ` / ${firstItem.unit}`}
                </span>
              </div>
            )}

            {remainingItems > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                +{remainingItems} produk lainnya
              </p>
            )}
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="mt-3 flex items-start gap-2">
        <MessageSquare size={15} className="mt-0.5 shrink-0 text-muted-foreground" />

        <p className="line-clamp-2 text-sm text-muted-foreground">{inquiry.notes}</p>
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
        <div className="flex min-w-0 items-center gap-1.5">
          <UserRound size={14} className="shrink-0 text-muted-foreground" />

          <span className="truncate text-xs text-muted-foreground">
            {inquiry.salesPersonName || 'Sales belum ditentukan'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 text-xs font-medium text-accent">
          Lihat detail
          <ChevronRight size={15} />
        </div>
      </div>
    </button>
  )
}
