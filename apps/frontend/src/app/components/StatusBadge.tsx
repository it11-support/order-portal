import type { OrderStatus } from '@repo/shared'
import { Check } from 'lucide-react'

export const STATUS_CONFIG: Record<OrderStatus, { label: string; bg: string; text: string }> = {
  draft: {
    label: 'Draft',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
  },
  pending: {
    label: 'Order Diterima',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
  },
  processing: {
    label: 'Diproses',
    bg: 'bg-purple-100',
    text: 'text-purple-700',
  },
  delivered: {
    label: 'Faktur Terbit',
    bg: 'bg-green-100',
    text: 'text-green-700',
  },
  cancelled: {
    label: 'Dibatalkan',
    bg: 'bg-red-100',
    text: 'text-red-700',
  },
}

export const ORDER_STEPS: OrderStatus[] = ['pending', 'processing', 'delivered']

export const StatusBadge = ({ status }: { status: OrderStatus }) => {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${config.bg} ${config.text}`}
    >
      {config.label}
    </span>
  )
}

export const StatusSteps = ({ status }: { status: OrderStatus }) => {
  const currentIndex = ORDER_STEPS.indexOf(status)

  if (currentIndex === -1) return null

  return (
    <ol className="flex w-full items-start">
      {ORDER_STEPS.map((step, index) => {
        const completed = index <= currentIndex
        const isLast = index === ORDER_STEPS.length - 1

        return (
          <li key={step} className="relative flex min-w-0 flex-1 flex-col items-center">
            {!isLast && (
              <div
                className={`absolute left-1/2 top-3.5 h-0.5 w-full ${
                  index < currentIndex ? 'bg-green-500' : 'bg-slate-200'
                }`}
              />
            )}

            <div
              className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full ${
                completed ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {completed ? (
                <Check size={15} strokeWidth={2.5} />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              )}
            </div>

            <span
              className={`mt-2 text-center text-[11px] font-semibold ${
                completed ? 'text-green-600' : 'text-muted-foreground'
              }`}
            >
              {STATUS_CONFIG[step].label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
