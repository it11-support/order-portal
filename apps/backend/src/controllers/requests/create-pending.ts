import { prisma, toJsonValue } from '@/utils'
import type { Prisma, Product } from '@/generated/prisma/client'
import type { CreateRequestInput } from './validation'
import { generateRequestNumber } from '@/services/order-number'
import { actorOf, customerSelect } from '@/services/requests/access'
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
  const { items, notes } = input

  if (input.status !== 'pending') {
    throw new Error('Status pesanan harus pending.')
  }

  const { snapshot, priceBasis } = buildRequestSnapshot({
    products,
    items,
    prices,
  })

  const id = await generateRequestNumber(input.channel)

  const include = {
    customer: { select: customerSelect },
    createdBy: { select: { name: true } },
  } satisfies Prisma.PortalRequestInclude

  const row = await prisma.portalRequest.create({
    data: {
      id,
      customerId,
      kind: 'order',
      notes,
      items: toJsonValue(snapshot),
      status: 'pending',
      source: actor.role === 'customer' ? 'customer' : 'sales',
      createdById,
      priceBasis,
    },
    include,
  })

  await invalidateRequestStats()

  return row
}