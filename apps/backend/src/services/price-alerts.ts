import { formatPrice, localDayRange, prisma } from '@/utils'
import { ws } from '@/services/websocket'
import { PRICE_INCREASE_ALERT_PERCENT } from './pricing/types'
import type { PriceMovement } from './pricing/types'

const itemNames = async (itemCodes: string[]) => {
  if (!itemCodes.length) return new Map<string, string>()

  const rows = await prisma.product.findMany({
    where: {
      itemCode: { in: itemCodes },
    },
    select: {
      itemCode: true,
      itemName: true,
    },
  })

  return new Map(
    rows.map((row) => [row.itemCode, row.itemName]),
  )
}

export interface PriceChangeAnnouncement {
  itemCode: string
  itemName: string
  oldPrice: number
  newPrice: number
  changePct: number
  currency: string | null
  formattedOld: string
  formattedNew: string
}

/**
 * Publishes detected customer price movements.
 *
 * Meaningful price increases generate customer notifications.
 * All detected movements are published through WebSocket.
 */
export const announcePriceChanges = async (
  customerId: bigint | string,
  movements: PriceMovement[],
): Promise<PriceChangeAnnouncement[]> => {
  if (!movements.length) return []

  const cid = BigInt(String(customerId))

  const customer = await prisma.customers.findUnique({
    where: { id: cid },
    select: { id: true },
  })

  if (!customer) return []

  const movedCodes = movements.map(
    (movement) => movement.itemCode,
  )

  const names = await itemNames(movedCodes)

  const announcements: PriceChangeAnnouncement[] =
    movements.map((movement) => ({
      itemCode: movement.itemCode,
      itemName:
        movement.itemName ??
        names.get(movement.itemCode) ??
        movement.itemCode,
      oldPrice: movement.oldPrice!,
      newPrice: movement.newPrice,
      changePct: movement.changePct,
      currency: movement.currency,
      formattedOld: formatPrice(
        movement.oldPrice!,
        movement.currency,
      ),
      formattedNew: formatPrice(
        movement.newPrice,
        movement.currency,
      ),
    }))

  const increased = announcements.filter(
    (alert) =>
      alert.changePct > 0 &&
      alert.changePct >= PRICE_INCREASE_ALERT_PERCENT,
  )

  const customerUser = await prisma.user.findFirst({
    where: {
      customerId: cid,
      isActive: true,
    },
    select: {
      id: true,
    },
  })

  if (increased.length && customerUser) {
    const alreadyNotified = await prisma.notification.findFirst({
      where: {
        userId: customerUser.id,
        type: 'price_increase',
        createdAt: localDayRange(),
      },
      select: {
        id: true,
      },
    })

    if (!alreadyNotified) {
      const summary = increased
        .map(
          (alert, index) =>
            `${index + 1}. ${alert.itemName}\n` +
            `   ${alert.formattedOld} → ${alert.formattedNew}`,
        )
        .join('\n\n')

      const notification = await prisma.notification.create({
        data: {
          userId: customerUser.id,
          title:
            increased.length === 1
              ? `Harga ${increased[0].itemName} naik`
              : `${increased.length} produk mengalami kenaikan harga`,
          message:
            `Terdapat perubahan harga pada produk berikut:\n\n${summary}`,
          type: 'price_increase',
          relatedId: increased[0].itemCode,
        },
      })

      ws.emitNotificationCreated(notification)
    }

    await prisma.priceChangeLog.updateMany({
      where: {
        customerId: cid,
        itemCode: {
          in: increased.map((alert) => alert.itemCode),
        },
        direction: 'up',
        notifiedAt: null,
      },
      data: {
        notifiedAt: new Date(),
      },
    })
  }

  ws.emitPriceIncreased(
    cid.toString(),
    announcements.map((alert) => ({
      itemCode: alert.itemCode,
      itemName: alert.itemName,
      oldPrice: alert.oldPrice,
      newPrice: alert.newPrice,
      changePct: alert.changePct,
    })),
  )

  return announcements
}