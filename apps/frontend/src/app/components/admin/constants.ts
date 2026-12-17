import type { OrderStatus } from '@repo/shared'

export const COPY = {
  order: {
    title: 'Admin — Pesanan',
    empty: 'Tidak ada pesanan',
    list: 'orders',
    eyebrow: 'Pesanan',
  },
}

export const PAGE_SIZE = 20

export const STATUSES: OrderStatus[] = [
  'draft',
  'pending',
  'confirmed',
  'processing',
  'delivered',
  'cancelled',
]

export const LIST_PATH = {
  order: '/admin/orders',
}