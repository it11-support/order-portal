import type { Inquiry } from '@repo/shared'
import { fmtDate } from '@lib'
import { InquiryStatusBadge } from './InquiryStatusBadge'

type Props = {
  inquiry: Inquiry
}

export const InquiryDetailInfo = ({ inquiry }: Props) => {
  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Nomor Inquiry</p>

          <h2 className="mt-1 text-base font-bold">{inquiry.inquiryNumber}</h2>

          <p className="mt-1 text-xs text-muted-foreground">{fmtDate(inquiry.createdAt)}</p>
        </div>

        <InquiryStatusBadge status={inquiry.status} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Pelanggan</p>

          <p className="mt-1 text-sm font-semibold">{inquiry.customerName}</p>

          <p className="mt-0.5 text-xs text-muted-foreground">{inquiry.cardCode}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">Sales</p>

          <p className="mt-1 text-sm font-semibold">
            {inquiry.salesPersonName || 'Belum ditentukan'}
          </p>
        </div>

        {inquiry.respondedAt && (
          <div>
            <p className="text-xs text-muted-foreground">Tanggal respons</p>

            <p className="mt-1 text-sm font-medium">{fmtDate(inquiry.respondedAt)}</p>
          </div>
        )}

        {inquiry.closedAt && (
          <div>
            <p className="text-xs text-muted-foreground">Tanggal selesai</p>

            <p className="mt-1 text-sm font-medium">{fmtDate(inquiry.closedAt)}</p>
          </div>
        )}
      </div>
    </div>
  )
}
