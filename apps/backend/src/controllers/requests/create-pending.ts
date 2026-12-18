import { prisma, toJsonValue } from '@/utils'
import type { Prisma, Product } from '@/generated/prisma/client'
import type { CreateRequestInput } from './validation'
import { generateRequestNumber } from '@/services/order-number'
import { actorOf, customerSelect } from '@/services/requests/access'
import { settleInquiryOrderability } from '@/services/price-alerts'
import { buildRequestSnapshot } from '@/services/requests/request-snapshot'
import { invalidateRequestStats } from '@/services'
import type { EffectivePrice } from '@/services/pricing/types'

type PendingContext = {
  actor: NonNullable<ReturnType<typeof actorOf>>
  customerId: bigint
  input: CreateRequestInput
  products: Product[]
  prices: Map<string, EffectivePrice>
  createdById: number
}

export const createPendingRequest = async ({
  actor,
  customerId,
  input,
  products,
  prices,
  createdById,
}: PendingContext) => {
  const { kind, items, notes } = input

  if (input.status !== 'pending') {
    throw new Error('Status request harus pending.')
  }

  const { snapshot, priceBasis } = buildRequestSnapshot({
    products,
    items,
    prices,
    kind,
  })


  const id = await generateRequestNumber(kind)

  const include = {
    customer: { select: customerSelect },
    createdBy: { select: { name: true } },
  } satisfies Prisma.PortalRequestInclude

  // Save request and convert parent inquiry atomically.
  const row = await prisma.$transaction(async (tx) => {
    const created = await tx.portalRequest.create({
      data: {
        id,
        customerId,
        kind,
        notes,
        items: toJsonValue(snapshot),
        status: 'pending',
        source: actor.role === 'customer' ? 'customer' : 'sales',
        createdById,
        priceBasis
      },
      include,
    })

    return created
  })

  await invalidateRequestStats()

  // Only pending inquiries need automatic orderability settlement.
  if (kind === 'quote' && (await settleInquiryOrderability(row.id))) {
    return prisma.portalRequest.findUniqueOrThrow({
      where: { id: row.id },
      include,
    })
  }

  return row
}
