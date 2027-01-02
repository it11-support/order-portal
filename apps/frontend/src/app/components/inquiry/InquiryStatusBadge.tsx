import type { InquiryStatus } from '@repo/shared'

const STATUS_CONFIG: Record<InquiryStatus, { label: string; className: string }> = {
  pending: {
    label: 'Menunggu Respons',
    className: 'bg-amber-50 text-amber-700',
  },
  responded: {
    label: 'Direspons',
    className: 'bg-blue-50 text-blue-700',
  },
  closed: {
    label: 'Selesai',
    className: 'bg-emerald-50 text-emerald-700',
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-red-50 text-red-600',
  },
}

type Props = {
  status: InquiryStatus
}

export const InquiryStatusBadge = ({ status }: Props) => {
  const config = STATUS_CONFIG[status]

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        whitespace-nowrap rounded-full
        px-2.5 py-1 text-[11px] font-medium
        ${config.className}
      `}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  )
}
