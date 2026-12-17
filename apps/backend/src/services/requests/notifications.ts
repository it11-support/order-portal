import type { AuthenticatedRequest } from '@auth'
import { prisma, unique } from '@/utils'
import { customerRecipientFor, staffRecipientsFor } from '@/services/audience'
import { ws } from '@/services/websocket'
import { RequestStatusRow } from './types'

// Persisted notifications and realtime events for a successful status transition.
export const publishRequestStatusChange = async (
  req: AuthenticatedRequest,
  row: RequestStatusRow,
  effectiveStatus: string,
  salesNotes?: string,
): Promise<void> => {
  if (row.kind !== 'order' && row.kind !== 'quote') {
    throw new Error(`Jenis permintaan tidak valid: ${row.kind}`)
  }

  const kindLabel = 'Pesanan'

  const [customerUser, staffRecipients] = await Promise.all([
    customerRecipientFor(row.customerId),
    staffRecipientsFor({ SlpCode: row.customer.SlpCode }),
  ])

  const senderId = Number(req.user?.id)

  const targets = unique([
    ...(customerUser ? [customerUser.id] : []),
    ...staffRecipients.map((user) => user.id),
  ]).filter((userId) => userId !== senderId)


  if (targets.length > 0) {
    const notifications = await prisma.notification.createManyAndReturn({
      data: targets.map((userId) => ({
        userId,
        title: `${kindLabel} ${row.id} diperbarui`,
        message: `Status sekarang: ${effectiveStatus}.`,
        type: 'status_update',
        relatedId: row.id,
        kind: 'order',
      })),
    })

    for (const notification of notifications) {
      ws.emitNotificationCreated(notification)
    }
  }

  ws.emitOrderStatusChanged(
    row.id,
    String(row.customerId),
    row.status,
    effectiveStatus,
    'order',
    salesNotes,
  )
}
