import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import type { PortalRequestWhereInput } from '@/generated/prisma/models'

import { parseDateRange, prisma } from '@/utils'
import { currentCustomer } from '@/services/customer-catalog'
import { reconcileRequests } from '@/services/sap-sync'
import {
  actorOf,
  deniedMessage,
  customerSelect,
} from '@/services/requests/access'
import type { Actor } from '@/services/requests/access'
import {
  serialize,
  serializeList,
} from '@/services/requests/serializer'
import { getCachedRequestStats } from '@/services'
import { getInvoiceDetails } from '@/services/requests/invoice-details'
import { prepareReorder } from '@/services/requests/reorder'

const VALID_STATUSES = new Set([
  'draft',
  'pending',
  'confirmed',
  'processing',
  'invoiced',
  'cancelled',
])

const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100
const SAP_RECONCILE_INTERVAL_MS = 10 * 60_000

const parsePositiveInt = (
  value: unknown,
  fallback: number,
): number => {
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    return fallback
  }

  const parsed = Number(value)

  return Number.isSafeInteger(parsed) ? parsed : fallback
}

const requestInclude = {
  customer: { select: customerSelect },
  createdBy: { select: { name: true } },
} as const

const deny = (
  res: Response,
  message: string,
  status = 403,
) => res.status(status).json({ message })

const validateStatus = (value: unknown): value is string =>
  typeof value === 'string' && VALID_STATUSES.has(value)

const validateCardCode = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const buildAccessFilter = async (
  req: AuthenticatedRequest,
  actor: Actor,
): Promise<PortalRequestWhereInput | null> => {
  if (actor.role === 'customer') {
    const customer = await currentCustomer(req)

    if (!customer) return null

    return {
      customerId: BigInt(String(customer.id)),
    }
  }

  if (actor.role === 'sales_admin') {
    return {
      customer: {
        SlpCode: actor.slpCode,
      },
    }
  }

  return {}
}

const checkRowAccess = (
  req: AuthenticatedRequest,
  actor: Actor,
  row: {
    customerId: bigint
    customer: { SlpCode: number | null }
  },
): string | null => {
  if (
    actor.role === 'customer' &&
    String(row.customerId) !== String(req.user?.customerId)
  ) {
    return 'Akses ditolak.'
  }

  if (
    actor.role === 'sales_admin' &&
    row.customer.SlpCode !== actor.slpCode
  ) {
    return 'Akses ditolak. Hanya pelanggan dengan SlpCode Anda.'
  }

  return null
}

export const listRequests = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const actor = actorOf(req)

  if (!actor) {
    return deny(res, deniedMessage(req))
  }

  const where = await buildAccessFilter(req, actor)

  if (!where) {
    return deny(res, 'Akun pelanggan tidak aktif.')
  }

  // Filter customer
  const customerFilter = req.query.cardCode

  if (customerFilter !== undefined) {
    if (!validateCardCode(customerFilter)) {
      return deny(res, 'CardCode tidak valid.', 400)
    }

    const cardCode = customerFilter.trim()

    const customer = await prisma.customers.findUnique({
      where: { CardCode: cardCode },
      select: { id: true },
    })

    if (!customer) {
      return deny(res, 'Pelanggan tidak ditemukan.', 404)
    }

    if (
      actor.role === 'customer' &&
      where.customerId !== customer.id
    ) {
      return deny(res, 'Akses ditolak.')
    }

    if (actor.role !== 'customer') {
      where.customerId = customer.id
    }
  }

  // Filter tanggal
  try {
    const dateRange = parseDateRange(
      req.query.dateFrom,
      req.query.dateTo,
    )

    if (dateRange) {
      where.createdAt = dateRange
    }
  } catch {
    return deny(res, 'Rentang tanggal tidak valid.', 400)
  }

  // Statistik tanpa filter status
  const statsWhere: PortalRequestWhereInput = { ...where }

  // Filter status
  const statusFilter = req.query.status

  if (statusFilter !== undefined) {
    if (!validateStatus(statusFilter)) {
      return deny(res, 'Filter status tidak valid.', 400)
    }

    where.status = statusFilter
  }

  // Pagination
  const page = parsePositiveInt(req.query.page, 1)

  const limit = Math.min(
    parsePositiveInt(req.query.limit, DEFAULT_PAGE_SIZE),
    MAX_PAGE_SIZE,
  )

  const skip = (page - 1) * limit

  if (!Number.isSafeInteger(skip)) {
    return deny(res, 'Pagination tidak valid.', 400)
  }

  const [[rows, total], stats] = await Promise.all([
    prisma.$transaction([
      prisma.portalRequest.findMany({
        where,
        include: requestInclude,
        orderBy: [
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
        skip,
        take: limit,
      }),

      prisma.portalRequest.count({
        where,
      }),
    ]),

    getCachedRequestStats(statsWhere),
  ])

  const cutoff = Date.now() - SAP_RECONCILE_INTERVAL_MS

  const staleRows = rows.filter((row) => {
    if (row.status === 'draft') {
      return false
    }

    return (
      !row.sapSyncedAt ||
      row.sapSyncedAt.getTime() <= cutoff
    )
  })

  const views = staleRows.length
    ? await reconcileRequests(staleRows)
    : undefined

  res.setHeader('Cache-Control', 'no-store')

  return res.json({
    data: rows.map((row) => serializeList(row, views, actor)),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
    stats,
  })
}

export const getRequest = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const actor = actorOf(req)

  if (!actor) {
    return deny(res, deniedMessage(req))
  }

  const accessFilter = await buildAccessFilter(req, actor)

  if (!accessFilter) {
    return deny(res, 'Akun pelanggan tidak aktif.')
  }

  const id = String(req.params.id)

  const row = await prisma.portalRequest.findFirst({
    where: {
      id,
      ...accessFilter,
    },
    include: requestInclude,
  })

  if (!row) {
    return deny(res, 'Pesanan tidak ditemukan.', 404)
  }

  const accessError = checkRowAccess(req, actor, row)

  if (accessError) {
    return deny(res, accessError)
  }

  res.setHeader('Cache-Control', 'no-store')

  const views = await reconcileRequests([row])
  const data = serialize(row, views, actor)

  if (data.status !== 'invoiced') {
    return res.json({ data })
  }

  const invoiceItems = await getInvoiceDetails(row.id)

  const invoices = data.invoices.flatMap((invoice) => {
    if (
      !invoice ||
      typeof invoice !== 'object' ||
      Array.isArray(invoice)
    ) {
      return []
    }

    const items = invoiceItems.filter(
      (item) =>
        item.docEntry === invoice.docEntry &&
        item.docNum === invoice.docNum,
    )

    if (!items.length) return []

    return [
      {
        ...invoice,
        items,
      },
    ]
  })

  return res.json({
    data: {
      ...data,
      invoices,
    },
  })
}

export const getReorder = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const actor = actorOf(req)

  if (!actor) {
    return deny(res, deniedMessage(req))
  }

  if (actor.role !== 'customer') {
    return deny(
      res,
      'Pesan ulang hanya tersedia untuk pelanggan.',
    )
  }

  const accessFilter = await buildAccessFilter(req, actor)

  if (!accessFilter) {
    return deny(res, 'Akun pelanggan tidak aktif.')
  }

  const id = String(req.params.id)

  const row = await prisma.portalRequest.findFirst({
    where: {
      id,
      ...accessFilter,
    },
    include: requestInclude,
  })

  if (!row) {
    return deny(res, 'Pesanan tidak ditemukan.', 404)
  }

  const accessError = checkRowAccess(req, actor, row)

  if (accessError) {
    return deny(res, accessError)
  }

  const views = await reconcileRequests([row])
  const data = serialize(row, views, actor)

  if (!data.canReorder) {
    return res.status(409).json({
      message: 'Pesanan ini belum dapat dipesan ulang.',
    })
  }

  const result = await prepareReorder(req, row.items)

  if (!result) {
    return deny(res, 'Akun pelanggan tidak aktif.')
  }

  res.setHeader('Cache-Control', 'no-store')

  return res.json({
    data: {
      orderId: row.id,
      items: result.items,
      unavailableItems: result.unavailableItems,
    },
  })
}