
import { prisma, toJsonValue } from '@/utils'
import type { CreateRequestInput } from './validation'
import type { Product } from '@/generated/prisma/client'
import { generateRequestNumber } from '@/services/order-number'
import { actorOf, customerSelect } from '@/services/requests/access'
import { buildRequestSnapshot } from '@/services/requests/request-snapshot'
import { invalidateRequestStats } from '@/services'
import type { EffectivePrice } from '@/services/pricing/types'

type DraftContext = {
  actor: NonNullable<ReturnType<typeof actorOf>>
  customerId: bigint
  input: CreateRequestInput
  products: Product[]
  prices: Map<string, EffectivePrice>
  parentInquiry: {
    id: string
  } | null
  createdById: number
}

export const createDraftRequest = async ({
  actor,
  customerId,
  input,
  products,
  prices,
  parentInquiry,
  createdById,
}: DraftContext) => {
  if (input.kind !== 'order' || input.status !== 'draft') {
    throw new Error('Draft hanya tersedia untuk order.')
  }

  const { snapshot } = buildRequestSnapshot({
    products,
    items: input.items,
    prices,
    kind: 'order',
  })

  const id = await generateRequestNumber('order')

  const order = await prisma.portalRequest.create({
    data: {
      id,
      customerId,
      kind: 'order',
      notes: input.notes,
      items: toJsonValue(snapshot),
      status: 'draft',
      source: actor.role === 'customer' ? 'customer' : 'sales',
      createdById,
      inquiryId: parentInquiry?.id ?? null,
    },
    include: {
      customer: { select: customerSelect },
      createdBy: { select: { name: true } },
    },
  })

  await invalidateRequestStats()

  return order
}
