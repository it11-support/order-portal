import { Package, Tag } from 'lucide-react'

import type { InquiryMessage, InquiryMessageItem } from '@repo/shared'
import { formatRupiah } from '@/lib/formatCurrency'

type InquiryMessageBubbleProps = {
  message: InquiryMessage
  isOwn: boolean
}

const roleLabels: Record<string, string> = {
  customer: 'Customer',
  sales_admin: 'Sales',
  admin: 'Admin',
}

const formatTime = (value: string) => {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  }).format(new Date(value))
}

const formatQuantity = (value: number) => {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 6,
  }).format(value)
}

const MessageItemCard = ({ item }: { item: InquiryMessageItem }) => {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white text-foreground">
      {/* Product */}
      <div className="flex items-start gap-2 p-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <Package size={16} className="text-muted-foreground" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-xs font-semibold leading-relaxed">{item.itemName}</p>

          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {item.itemCode}

            {item.unit && ` · ${item.unit}`}
          </p>
        </div>
      </div>

      {/* Quantity */}
      {item.quantity != null && (
        <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2">
          <span className="text-xs text-muted-foreground">Quantity</span>

          <span className="text-xs font-semibold">
            {formatQuantity(item.quantity)}
            {item.unit && ` ${item.unit}`}
          </span>
        </div>
      )}

      {/* Requested price */}
      {item.requestedPrice != null && (
        <div className="border-t border-amber-100 bg-amber-50 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-amber-700">
            <Tag size={12} />

            <span className="text-[11px] font-medium">Harga diminta</span>
          </div>

          <p className="mt-1 text-base font-semibold text-amber-800">
            {formatRupiah(item.requestedPrice)}

            {item.unit && <span className="ml-1 text-[11px] font-normal">/ {item.unit}</span>}
          </p>
        </div>
      )}

      {/* Offered price */}
      {item.offeredPrice != null && (
        <div className="border-t border-emerald-100 bg-emerald-50 px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-emerald-700">
            <Tag size={12} />

            <span className="text-[11px] font-medium">Harga penawaran</span>
          </div>

          <p className="mt-1 text-base font-semibold text-emerald-800">
            {formatRupiah(item.offeredPrice)}

            {item.unit && <span className="ml-1 text-[11px] font-normal">/ {item.unit}</span>}
          </p>
        </div>
      )}
    </div>
  )
}

export const InquiryMessageBubble = ({ message, isOwn }: InquiryMessageBubbleProps) => {
  const items = message.items ?? []

  const roleLabel = message.userRole ? (roleLabels[message.userRole] ?? message.userRole) : null

  const senderName = isOwn ? 'Anda' : message.userName || roleLabel || 'Pengguna'

  return (
    <div className={`flex w-full ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`flex min-w-0 max-w-[90%] flex-col gap-1 sm:max-w-[80%] ${
          isOwn ? 'items-end' : 'items-start'
        }`}
      >
        {/* Sender */}
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          <span className="text-[11px] font-semibold text-foreground">{senderName}</span>

          {roleLabel && <span className="text-[10px] text-muted-foreground">· {roleLabel}</span>}
        </div>

        {/* Message bubble */}
        <div
          className={`min-w-0 rounded-2xl px-3 py-2.5 ${
            isOwn
              ? 'rounded-tr-sm bg-primary text-primary-foreground'
              : 'rounded-tl-sm border border-border bg-secondary text-foreground'
          } ${items.length > 0 ? 'w-72.5 max-w-full sm:w-[320px]' : ''}`}
        >
          {/* Message text */}
          {message.message && (
            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">
              {message.message}
            </p>
          )}

          {/* Product attachments */}
          {items.length > 0 && (
            <div className={`flex flex-col gap-2 ${message.message ? 'mt-3' : ''}`}>
              {items.map((item) => (
                <MessageItemCard key={item.id} item={item} />
              ))}
            </div>
          )}

          {/* Time */}
          <div
            className={`mt-1.5 text-right text-[10px] ${
              isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'
            }`}
          >
            {formatTime(message.createdAt)}
          </div>
        </div>
      </div>
    </div>
  )
}
