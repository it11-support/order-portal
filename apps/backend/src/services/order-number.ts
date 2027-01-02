import { prisma } from '@/utils'
import { formatDatePrefix, type OrderChannel } from '@repo/shared'

const PREFIXES: Record<OrderChannel, string> = {
  portal: 'ORD-',
  saleshub: 'ORD-SH-',
}

const getDatePrefix = (channel: OrderChannel): string => {
  return `${PREFIXES[channel]}${formatDatePrefix(new Date())}-`
}

export const generateOrderNumber = async (
  channel: OrderChannel = 'portal',
): Promise<string> => {
  const prefix = getDatePrefix(channel)

  const lastOrder = await prisma.portalRequest.findFirst({
    where: {
      id: { startsWith: prefix },
    },
    orderBy: { id: 'desc' },
    select: { id: true },
  })

  let sequence = 1

  if (lastOrder) {
    const lastSequence = parseInt(lastOrder.id.slice(prefix.length), 10)

    if (!Number.isNaN(lastSequence)) {
      sequence = lastSequence + 1
    }
  }

  return `${prefix}${String(sequence).padStart(4, '0')}`
}

export const generateRequestNumber = async (
  channel: OrderChannel = 'portal',
): Promise<string> => {
  return generateOrderNumber(channel)
}