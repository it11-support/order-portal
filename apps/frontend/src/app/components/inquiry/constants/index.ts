import { InquiryStatus } from "@repo/shared";

export const STATUS_CONFIG: Record<InquiryStatus, { label: string; className: string }> = {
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

export const INQUIRY_UPDATED_EVENT = 'inquiry:updated'

export const roleLabels: Record<string, string> = {
  customer: 'Customer',
  sales_admin: 'Sales',
  admin: 'Admin',
}

