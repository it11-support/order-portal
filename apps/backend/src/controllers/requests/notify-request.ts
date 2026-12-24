import { prisma } from '@/utils'
import { actorOf } from '@/services/requests/access'
import type { AuthenticatedRequest } from '@/auth'
import {
  adminRecipients,
  customerRecipientFor,
  staffRecipientsFor,
} from '@/services/audience'
import { ws } from '@/services/websocket'

type Actor = NonNullable<ReturnType<typeof actorOf>>

type RequestRow = Awaited<
  ReturnType<typeof import('./create-pending').createPendingRequest>
>

type SnapshotItem = {
  product?: {
    id?: string | number | bigint
    itemName?: string
    itemCode?: string
  } | null
  qty?: number
  price?: number
  lineTotal?: number | null
}

export const notifyRequestCreated = async (
  row: RequestRow,
  actor: Actor,
  req: AuthenticatedRequest,
): Promise<void> => {
  const customerLabel =
    row.customer.CardName ||
    row.customer.CntctPrsn ||
    'pelanggan'

  const recipients =
    actor.role === 'customer'
      ? await staffRecipientsFor(row.customer)
      : []

  if (actor.role !== 'customer') {
    const customerUser = await customerRecipientFor(row.customerId)

    if (customerUser) {
      recipients.push(customerUser)
    }
  }

  if (actor.role === 'sales_admin') {
    const admins = await adminRecipients()
    recipients.push(...admins)
  }

  const createdNotifications =
    await prisma.notification.createManyAndReturn({
      data: recipients.map((user) => ({
        userId: user.id,
        title:
          actor.role === 'customer'
            ? `Pesanan baru dari ${customerLabel}`
            : `Pesanan baru untuk ${customerLabel}`,
        message:
          actor.role === 'customer'
            ? `Pesanan ${row.id} menunggu tindakan.`
            : `Pesanan ${row.id} dibuat oleh sales ${req.user!.name}.`,
        type: 'new_order',
        relatedId: row.id,
      })),
    })

  for (const notification of createdNotifications) {
    ws.emitNotificationCreated(notification)
  }

  const snapshot = Array.isArray(row.items)
    ? (row.items as SnapshotItem[])
    : []

  const itemsWithPricing = snapshot.map((item) => ({
    itemCode: String(item.product?.itemCode ?? ''),
    productName: item.product?.itemName ?? 'Unknown',
    qty: item.qty ?? 1,
    price: item.price ?? 0,
    total: item.lineTotal ?? 0,
  }))

  const totalAmount = itemsWithPricing.reduce(
    (sum, item) => sum + item.total,
    0,
  )

  ws.emitOrderCreated(
    row.id,
    String(row.customerId),
    customerLabel,
    itemsWithPricing,
    totalAmount,
  )
}