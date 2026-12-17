import type { OrderStatus } from '@repo/shared'

export const STATUS_CONFIG: Record<OrderStatus, { label: string; bg: string; text: string }> = {
  draft: {
    label: 'Draft',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
  },
  pending: {
    label: 'Menunggu konfirmasi',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
  },
  confirmed: {
    label: 'Dikonfirmasi',
    bg: 'bg-blue-100',
    text: 'text-blue-700',
  },
  processing: {
    label: 'Diproses',
    bg: 'bg-purple-100',
    text: 'text-purple-700',
  },
  delivered: {
    label: 'Selesai',
    bg: 'bg-green-100',
    text: 'text-green-700',
  },
  cancelled: {
    label: 'Dibatalkan',
    bg: 'bg-red-100',
    text: 'text-red-700',
  },
  ready: {
    label: 'Siap dipesan',
    bg: 'bg-teal-100',
    text: 'text-teal-700',
  },
  converted: {
    label: 'Sudah jadi pesanan',
    bg: 'bg-green-100',
    text: 'text-green-700',
  },
}

export const ORDER_STEPS: OrderStatus[] = ['pending', 'confirmed', 'processing', 'delivered']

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
    <ol className="relative space-y-3 pl-6">
      {ORDER_STEPS.map((step, index) => {
        const done = index < currentIndex
        const active = index === currentIndex
        const isLast = index === ORDER_STEPS.length - 1

        return (
          <li key={step} className="relative flex gap-3">
            <span className="flex w-2.5 shrink-0 flex-col items-center">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full border-2 ${
                  active
                    ? 'bg-accent border-accent'
                    : done
                      ? 'bg-accent/40 border-accent/40'
                      : 'bg-white border-border'
                }`}
              />

              {!isLast && (
                <span
                  className={`min-h-6 w-0.5 flex-1 rounded-full ${
                    done ? 'bg-accent/40' : 'bg-border'
                  }`}
                />
              )}
            </span>

            <div className="flex flex-col pt-0.5">
              <span
                className={`text-[11px] font-bold leading-tight ${
                  active ? 'text-foreground' : done ? 'text-foreground/70' : 'text-muted-foreground'
                }`}
              >
                {STATUS_CONFIG[step].label}
              </span>

              <span className="text-[10px] text-muted-foreground">
                {active ? 'Sekarang' : done ? 'Selesai' : 'Menunggu'}
              </span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
