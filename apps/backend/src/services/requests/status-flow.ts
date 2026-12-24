import type { Actor } from './access'

type FlowRole = 'admin' | 'sales' | 'customer' | 'system'

type StatusFlow = {
  next: Record<string, FlowRole[]>
}

export const FLOW: Record<string, StatusFlow> = {
  draft: {
    next: {
      pending: ['sales', 'admin', 'customer'],
      cancelled: ['sales', 'admin', 'customer'],
    },
  },
  pending: {
    next: {
      confirmed: ['admin'],
      cancelled: ['admin'],
    },
  },
  confirmed: {
    next: {
      processing: ['admin'],
      cancelled: ['admin'],
    },
  },
  processing: {
    next: {
      invoiced: ['admin'],
      cancelled: ['admin'],
    },
  },
  invoiced: {
    next: {},
  },
  cancelled: {
    next: {},
  },
}

export const actorRoleName = (actor: Actor): FlowRole =>
  actor.role === 'admin'
    ? 'admin'
    : actor.role === 'sales_admin'
      ? 'sales'
      : 'customer'