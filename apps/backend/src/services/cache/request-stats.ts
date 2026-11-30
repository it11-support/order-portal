import { prisma } from '@/utils'
import { cache } from '@/utils/cache'
import { CACHE_KEYS, CACHE_TTL } from './keys'
import type { PortalRequestWhereInput } from '@/generated/prisma/models'

const fetchRequestStats = async (
  where: PortalRequestWhereInput,
): Promise<Record<string, number>> => {
  const rows = await prisma.portalRequest.groupBy({
    by: ['status'],
    where,
    _count: {
      _all: true,
    },
  })

  return Object.fromEntries(
    rows.map((row) => [
      row.status,
      row._count._all,
    ]),
  )
}

export const getCachedRequestStats = async (
  where: PortalRequestWhereInput,
): Promise<Record<string, number>> => {
  const version = await cache.getVersion(
    CACHE_KEYS.request.version,
  )

  if (version === null) {
    return fetchRequestStats(where)
  }

  return cache.remember(
    CACHE_KEYS.request.stats(where, version),
    CACHE_TTL.REQUEST_STATS,
    () => fetchRequestStats(where),
  )
}

export const invalidateRequestStats = async (): Promise<void> => {
  await cache.increment(CACHE_KEYS.request.version)
}