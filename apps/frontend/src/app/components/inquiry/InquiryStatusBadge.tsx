import type { InquiryStatusBadgeProps } from '@repo/shared'
import { STATUS_CONFIG } from './constants'

export const InquiryStatusBadge = ({ status }: InquiryStatusBadgeProps) => {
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
