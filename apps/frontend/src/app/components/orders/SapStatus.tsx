import { CircleDot, CheckCircle2, XCircle, AlertTriangle, FileCheck } from 'lucide-react'

import type { SapLink, SapInvoice } from '@repo/shared'

type DisplayStatus = SapLink['status'] | 'invoiced'

const CONFIG: Record<DisplayStatus, { label: string; icon: React.JSX.Element; className: string }> =
  {
    open: {
      label: 'Menunggu Proses',
      icon: <CircleDot size={13} />,
      className: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    closed: {
      label: 'Diproses',
      icon: <CheckCircle2 size={13} />,
      className: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    invoiced: {
      label: 'Faktur Terbit',
      icon: <FileCheck size={13} />,
      className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    canceled: {
      label: 'Dibatalkan',
      icon: <XCircle size={13} />,
      className: 'bg-red-50 text-red-700 border-red-200',
    },
    unknown: {
      label: 'Belum diketahui',
      icon: <AlertTriangle size={13} />,
      className: 'bg-slate-100 text-slate-600 border-slate-200',
    },
  }

type Props = {
  sap?: SapLink | null
  invoices?: SapInvoice[]
}
export const SapStatusBadge = ({ sap, invoices = [] }: Props) => {
  if (!sap) return null

  const hasInvoice = invoices.some((invoice) => invoice.canceled === 'N')

  const status: DisplayStatus =
    sap.canceled || sap.status === 'canceled' ? 'canceled' : hasInvoice ? 'invoiced' : sap.status

  const config = CONFIG[status] ?? CONFIG.unknown

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${config.className}`}
    >
      {config.icon}
      {config.label}
      {sap.docNum ? ` (${sap.docNum})` : ''}
    </span>
  )
}
