import { prisma } from '@/utils'
import type { AuthenticatedRequest } from '@auth'

import type {
  Inquiry,
  InquiryStatus,
  InquiryListQuery,
  InquiryListResponse,
  CreateInquiryInput,
  RespondInquiryInput,
  InquiryMessage,
  InquiryMessagesResponse,
  CreateInquiryMessageInput,
  InquiryMessageItem,
} from '@repo/shared'

import type { Prisma } from '@/generated/prisma/client'
import { ws } from '../websocket'
import { resolveCatalogPrices } from '../categories'

type Actor = NonNullable<AuthenticatedRequest['user']>

type Transaction = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0]

const inquiryMessageInclude = {
  items: {
    include: {
      inquiry_item: true,
    },
    orderBy: {
      id: 'asc',
    },
  },
} satisfies Prisma.inquiry_messagesInclude

type InquiryMessageRecord =
  Prisma.inquiry_messagesGetPayload<{
    include: typeof inquiryMessageInclude
  }>

type InquiryMessageItemRecord =
  InquiryMessageRecord['items'][number]

type InquiryMessageSender = {
  name: string | null
  role: {
    name: string
  }
}

const emitInquiryNotifications = (
  notifications: Awaited<ReturnType<typeof notifyInquiry>>,
) => {
  for (const notification of notifications) {
    ws.emitNotificationCreated(notification)
  }
}

const inquiryInclude = {
  items: {
    orderBy: {
      id: 'asc' as const,
    },
  },
  customer: true,
} satisfies Prisma.inquiriesInclude

type InquiryRecord = Prisma.inquiriesGetPayload<{
  include: typeof inquiryInclude
}>

// ========================================
// ERROR
// ========================================

export class InquiryError extends Error {
  public readonly statusCode: number

  constructor(statusCode: number, message: string) {
    super(message)

    this.name = 'InquiryError'
    this.statusCode = statusCode
  }
}

// ========================================
// HELPERS
// ========================================

const toNumber = (
  value: Prisma.Decimal | number | null | undefined,
): number | null => {
  return value == null ? null : Number(value)
}

const toId = (
  value: bigint | number | string | null | undefined,
): string | null => {
  return value == null ? null : String(value)
}

const toDate = (value: Date | null): string | null => {
  return value?.toISOString() ?? null
}

const getActorId = (actor: Actor): bigint => {
  if (actor.id == null) {
    throw new InquiryError(401, 'User ID tidak valid')
  }

  return BigInt(actor.id)
}

const getRole = (actor: Actor) => {
  return actor.role.name
}

const isAdmin = (actor: Actor) => {
  return getRole(actor) === 'admin'
}

const isCustomer = (actor: Actor) => {
  return getRole(actor) === 'customer'
}

const isSales = (actor: Actor) => {
  return getRole(actor) === 'sales_admin'
}

const ensureSupportedRole = (actor: Actor) => {
  if (
    !isAdmin(actor) &&
    !isCustomer(actor) &&
    !isSales(actor)
  ) {
    throw new InquiryError(
      403,
      'Anda tidak memiliki akses inquiry',
    )
  }
}

// ========================================
// SERIALIZER
// ========================================

const serializeInquiry = (
  record: InquiryRecord,
): Inquiry => {
  return {
    id: String(record.id),
    inquiryNumber: record.inquiry_number,

    userId: String(record.user_id),
    userName: null,

    customerId: Number(record.customer_id),
    customerName: record.customer.CardName,
    cardCode: record.customer.CardCode,

    salesPersonId: toId(record.sales_person_id),
    salesPersonName: record.customer.SalesName ?? null,

    notes: record.notes,
    salesNotes: record.sales_notes,

    status: record.status as InquiryStatus,

    respondedBy: toId(record.responded_by),
    respondedAt: toDate(record.responded_at),
    closedAt: toDate(record.closed_at),

    createdAt: record.created_at.toISOString(),
    updatedAt: record.updated_at.toISOString(),

    items: record.items.map((item) => ({
      id: String(item.id),
      inquiryId: String(item.inquiry_id),

      itemCode: item.item_code,
      itemName: item.item_name,

      quantity: toNumber(item.quantity),
      unit: item.unit,

      currentPrice: toNumber(item.current_price),
      requestedPrice: toNumber(item.requested_price),
      offeredPrice: toNumber(item.offered_price),

      notes: item.notes,

      createdAt: item.created_at.toISOString(),
      updatedAt: item.updated_at.toISOString(),
    })),
  }
}


const serializeInquiryMessage = (
  record: InquiryMessageRecord,
  sender?: InquiryMessageSender | null,
): InquiryMessage => ({
  id: String(record.id),
  inquiryId: String(record.inquiry_id),
  userId: String(record.user_id),

  userName: sender?.name ?? null,
  userRole: sender?.role.name ?? null,

  message: record.message,
  createdAt: record.created_at.toISOString(),

  items: record.items.map(
    serializeInquiryMessageItem,
  ),
})

const serializeInquiryMessageItem = (
  record: InquiryMessageItemRecord,
): InquiryMessageItem => ({
  id: String(record.id),
  messageId: String(record.message_id),
  inquiryItemId: String(record.inquiry_item_id),

  itemCode: record.inquiry_item.item_code,
  itemName: record.inquiry_item.item_name,
  unit: record.inquiry_item.unit ?? null,

  requestedPrice:
    record.requested_price != null
      ? Number(record.requested_price)
      : null,

  offeredPrice:
    record.offered_price != null
      ? Number(record.offered_price)
      : null,

  quantity:
    record.quantity != null
      ? Number(record.quantity)
      : null,
})

// ========================================
// ACCESS CONTROL
// ========================================

const buildAccessWhere = (
  actor: Actor,
): Prisma.inquiriesWhereInput => {
  ensureSupportedRole(actor)

  if (isAdmin(actor)) {
    return {}
  }

  if (isCustomer(actor)) {
    if (actor.customerId == null) {
      throw new InquiryError(
        403,
        'Customer belum terhubung dengan akun',
      )
    }

    return {
      user_id: getActorId(actor),
      customer_id: Number(actor.customerId),
    }
  }

  if (isSales(actor)) {
    if (actor.slpCode == null) {
      throw new InquiryError(
        403,
        'Sales belum terhubung dengan akun',
      )
    }

    return {
      customer: {
        SlpCode: Number(actor.slpCode),
      },
    }
  }

  throw new InquiryError(403, 'Akses ditolak')
}

// ========================================
// FIND INQUIRY
// ========================================

const findAccessibleInquiry = async (
  actor: Actor,
  id: bigint,
  db: Transaction = prisma,
) => {
  const inquiry = await db.inquiries.findFirst({
    where: {
      AND: [
        { id },
        buildAccessWhere(actor),
      ],
    },
    include: inquiryInclude,
  })

  if (!inquiry) {
    throw new InquiryError(
      404,
      'Inquiry tidak ditemukan',
    )
  }

  return inquiry
}

// ========================================
// INQUIRY NUMBER
// ========================================

const generateInquiryNumber = async (
  tx: Transaction,
): Promise<string> => {
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Makassar',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const year = date.find((p) => p.type === 'year')?.value
  const month = date.find((p) => p.type === 'month')?.value
  const day = date.find((p) => p.type === 'day')?.value

  const prefix = `INQ-${year}${month}${day}-`

  // Prevent duplicate inquiry numbers
  // during concurrent requests.
  await tx.$queryRaw`
    SELECT 1::int AS locked
    FROM pg_advisory_xact_lock(
      hashtext(${prefix})::bigint
    )
  `

  const records = await tx.inquiries.findMany({
    where: {
      inquiry_number: {
        startsWith: prefix,
      },
    },
    select: {
      inquiry_number: true,
    },
  })

  const lastNumber = records.reduce((max, record) => {
    const sequence = Number(
      record.inquiry_number.slice(prefix.length),
    )

    return Number.isSafeInteger(sequence)
      ? Math.max(max, sequence)
      : max
  }, 0)

  return `${prefix}${String(lastNumber + 1).padStart(4, '0')}`
}

// ========================================
// CUSTOMER
// ========================================

const resolveCustomer = async (
  actor: Actor,
  tx: Transaction,
) => {
  if (actor.customerId == null) {
    throw new InquiryError(
      400,
      'Customer belum terhubung dengan akun',
    )
  }

  const customer = await tx.customers.findUnique({
    where: {
      id: Number(actor.customerId),
    },
  })

  if (!customer) {
    throw new InquiryError(
      404,
      'Customer tidak ditemukan',
    )
  }

  return customer
}

// ========================================
// SALES ASSIGNMENT
// ========================================

const resolveSalesPerson = async (
  tx: Transaction,
  slpCode: number | null,
) => {
  if (slpCode == null) {
    return null
  }

  return tx.salesPerson.findFirst({
    where: {
      slpCode,
    },
    select: {
      id: true,
    },
  })
}

// ========================================
// PREPARE ITEMS
// ========================================

const prepareInquiryItems = async (
  tx: Transaction,
  customerId: bigint,
  items: CreateInquiryInput['items'],
) => {
  if (!items?.length) {
    return []
  }

  const itemCodes = [
    ...new Set(items.map((item) => item.itemCode)),
  ]

  const products = await tx.product.findMany({
    where: {
      itemCode: {
        in: itemCodes,
      },
    },
    select: {
      itemCode: true,
      itemName: true,
      salesUnit: true,
    },
  })

  const productMap = new Map(
    products.map((product) => [
      product.itemCode,
      product,
    ]),
  )

  // Validasi produk
  for (const itemCode of itemCodes) {
    if (!productMap.has(itemCode)) {
      throw new InquiryError(
        400,
        `Produk ${itemCode} tidak ditemukan`,
      )
    }
  }

  // Gunakan pricing resolver existing
  const priceMap = await resolveCatalogPrices(
    customerId,
    products,
  )

  return items.map((item) => {
    const product = productMap.get(item.itemCode)!

    const pricing = priceMap.get(product.itemCode)

    return {
      item_code: product.itemCode,
      item_name: product.itemName,

      quantity: item.quantity ?? null,

      unit:
        item.unit ??
        product.salesUnit ??
        null,

      current_price: pricing?.finalPrice ?? null,

      requested_price: item.requestedPrice ?? null,

      notes: item.notes ?? null,
    }
  })
}

// ========================================
// NOTIFICATION
// ========================================

type InquiryNotificationEvent =
  | 'inquiry_created'
  | 'inquiry_responded'

const notifyInquiry = async (
  tx: Transaction,
  inquiry: InquiryRecord,
  event: InquiryNotificationEvent,
) => {
  const isCreated = event === 'inquiry_created'

  let recipientIds: number[] = []

  if (isCreated) {
    const slpCode = inquiry.customer.SlpCode

    if (slpCode != null) {
      const users = await tx.user.findMany({
        where: {
          salesPerson: {
            slpCode,
          },
          isActive: true,
          role: {
            name: 'sales_admin',
          },
        },
        select: {
          id: true,
        },
      })

      recipientIds = users.map((user) => user.id)
    }

    if (recipientIds.length === 0) {
      const admins = await tx.user.findMany({
        where: {
          isActive: true,
          role: {
            name: 'admin',
          },
        },
        select: {
          id: true,
        },
      })

      recipientIds = admins.map((user) => user.id)
    }
  } else {
    const customerUser = await tx.user.findFirst({
      where: {
        id: Number(inquiry.user_id),
        customerId: inquiry.customer_id,
        isActive: true,
      },
      select: {
        id: true,
      },
    })

    if (customerUser) {
      recipientIds = [customerUser.id]
    }
  }

  recipientIds = [...new Set(recipientIds)]

  if (!recipientIds.length) {
    return []
  }

  const title = isCreated
    ? 'Inquiry Baru'
    : 'Inquiry Telah Direspons'

  const message = isCreated
    ? `${inquiry.customer.CardName} mengirim inquiry ${inquiry.inquiry_number}.`
    : `Sales telah merespons inquiry ${inquiry.inquiry_number}.`

  return tx.notification.createManyAndReturn({
    data: recipientIds.map((userId) => ({
      userId,
      title,
      message,
      type: event,
      kind: 'inquiry',
      relatedId: String(inquiry.id),
      read: false,
      dismissed: false,
    })),
  })
}

const getInquiryAudience = async (
  tx: Transaction,
  inquiry: InquiryRecord,
): Promise<number[]> => {
  const slpCode = inquiry.customer.SlpCode

  const users = await tx.user.findMany({
    where: {
      isActive: true,
      OR: [
        {
          id: Number(inquiry.user_id),
          customerId: inquiry.customer_id,
        },
        {
          role: {
            name: 'admin',
          },
        },
        ...(slpCode != null
          ? [
            {
              role: {
                name: 'sales_admin',
              },
              salesPerson: {
                slpCode,
              },
            },
          ]
          : []),
      ],
    },
    select: {
      id: true,
    },
  })

  return [...new Set(users.map((user) => user.id))]
}

const notifyInquiryMessage = async (
  tx: Transaction,
  inquiry: InquiryRecord,
  actor: Actor,
) => {
  const actorId = Number(getActorId(actor))
  const isCustomer = getRole(actor) === 'customer'

  let recipientIds: number[] = []

  if (isCustomer) {
    const slpCode = inquiry.customer.SlpCode

    if (slpCode != null) {
      const sales = await tx.user.findMany({
        where: {
          isActive: true,
          role: {
            name: 'sales_admin',
          },
          salesPerson: {
            slpCode,
          },
        },
        select: {
          id: true,
        },
      })

      recipientIds = sales.map((user) => user.id)
    }
  } else {
    const customer = await tx.user.findFirst({
      where: {
        id: Number(inquiry.user_id),
        customerId: inquiry.customer_id,
        isActive: true,
      },
      select: {
        id: true,
      },
    })

    if (customer) {
      recipientIds = [customer.id]
    }
  }

  recipientIds = [...new Set(recipientIds)].filter(
    (id) => id !== actorId,
  )

  if (!recipientIds.length) return []

  return tx.notification.createManyAndReturn({
    data: recipientIds.map((userId) => ({
      userId,
      title: 'Balasan Inquiry Baru',
      message: isCustomer
        ? `${inquiry.customer.CardName} membalas inquiry ${inquiry.inquiry_number}.`
        : `Anda menerima balasan pada inquiry ${inquiry.inquiry_number}.`,
      type: 'inquiry_message',
      kind: 'inquiry',
      relatedId: String(inquiry.id),
      read: false,
      dismissed: false,
    })),
  })
}

// ========================================
// CREATE INQUIRY
// ========================================

export const createInquiry = async (
  actor: Actor,
  input: CreateInquiryInput,
): Promise<Inquiry> => {
  if (!isCustomer(actor)) {
    throw new InquiryError(
      403,
      'Hanya customer yang dapat membuat inquiry',
    )
  }

  const actorId = getActorId(actor)
  const notes = input.notes.trim()

  if (!notes || notes.length > 2000) {
    throw new InquiryError(
      400,
      'Catatan inquiry harus berisi 1–2000 karakter',
    )
  }

  const result = await prisma.$transaction(async (tx) => {
    const customer = await resolveCustomer(actor, tx)

    const salesPerson = await resolveSalesPerson(
      tx,
      customer.SlpCode,
    )

    const items = await prepareInquiryItems(
      tx,
      customer.id,
      input.items,
    )

    const inquiryNumber = await generateInquiryNumber(tx)

    const inquiry = await tx.inquiries.create({
      data: {
        inquiry_number: inquiryNumber,
        user_id: actorId,
        customer_id: customer.id,

        sales_person_id:
          salesPerson?.id == null
            ? null
            : BigInt(salesPerson.id),

        notes,
        status: 'pending',

        items: {
          create: items,
        },
      },
      include: inquiryInclude,
    })

    // Detail produk untuk pesan pertama
    const messageItems = inquiry.items
      .filter(
        (item) =>
          item.requested_price != null ||
          item.quantity != null,
      )
      .map((item) => ({
        inquiry_item_id: item.id,
        requested_price: item.requested_price,
        offered_price: null,
        quantity: item.quantity,
      }))

    // Buat pesan pertama dalam thread
    await tx.inquiry_messages.create({
      data: {
        inquiry_id: inquiry.id,
        user_id: actorId,
        message: notes,
        created_at: inquiry.created_at,

        items: {
          create: messageItems,
        },
      },
    })

    const notifications = await notifyInquiry(
      tx,
      inquiry,
      'inquiry_created',
    )

    const audience = await getInquiryAudience(
      tx,
      inquiry,
    )

    return {
      data: serializeInquiry(inquiry),
      notifications,
      audience,
    }
  })

  emitInquiryNotifications(result.notifications)

  ws.emitInquiryUpdated(
    result.audience,
    result.data.id,
    'created',
  )

  return result.data
}

// ========================================
// DATE FILTER
// ========================================

const parseDate = (
  value: string,
  endOfDay = false,
): Date => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new InquiryError(
      400,
      'Format tanggal harus YYYY-MM-DD',
    )
  }

  const time = endOfDay
    ? '23:59:59.999'
    : '00:00:00.000'

  const date = new Date(`${value}T${time}+08:00`)

  const normalized = new Date(`${value}T00:00:00Z`)

  if (
    Number.isNaN(date.getTime()) ||
    Number.isNaN(normalized.getTime()) ||
    normalized.toISOString().slice(0, 10) !== value
  ) {
    throw new InquiryError(400, 'Tanggal tidak valid')
  }

  return date
}

// ========================================
// GET INQUIRIES
// ========================================

export const getInquiries = async (
  actor: Actor,
  query: InquiryListQuery,
): Promise<InquiryListResponse> => {
  const page = Math.max(1, query.page ?? 1)

  const pageSize = Math.min(
    100,
    Math.max(1, query.pageSize ?? 20),
  )

  const filters: Prisma.inquiriesWhereInput[] = [
    buildAccessWhere(actor),
  ]

  if (query.status) {
    filters.push({
      status: query.status,
    })
  }

  if (query.customerId != null) {
    filters.push({
      customer_id: query.customerId,
    })
  }

  if (query.salesPersonId && isAdmin(actor)) {
    if (!/^[1-9]\d*$/.test(query.salesPersonId)) {
      throw new InquiryError(
        400,
        'Sales person ID tidak valid',
      )
    }

    const salesPersonId = BigInt(query.salesPersonId)

    if (salesPersonId > 9223372036854775807n) {
      throw new InquiryError(
        400,
        'Sales person ID tidak valid',
      )
    }

    filters.push({
      sales_person_id: salesPersonId,
    })
  }

  if (query.dateFrom || query.dateTo) {
    const from = query.dateFrom
      ? parseDate(query.dateFrom)
      : undefined

    const to = query.dateTo
      ? parseDate(query.dateTo, true)
      : undefined

    if (from && to && from > to) {
      throw new InquiryError(
        400,
        'Rentang tanggal tidak valid',
      )
    }

    filters.push({
      created_at: {
        gte: from,
        lte: to,
      },
    })
  }

  const search = query.search?.trim()

  if (search) {
    filters.push({
      OR: [
        {
          inquiry_number: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          notes: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          customer: {
            CardName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          customer: {
            CardCode: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          items: {
            some: {
              OR: [
                {
                  item_code: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
                {
                  item_name: {
                    contains: search,
                    mode: 'insensitive',
                  },
                },
              ],
            },
          },
        },
      ],
    })
  }

  const where: Prisma.inquiriesWhereInput = {
    AND: filters,
  }

  const [records, total] = await prisma.$transaction([
    prisma.inquiries.findMany({
      where,

      include: inquiryInclude,

      orderBy: [
        { updated_at: 'desc' },
        { id: 'desc' },
      ],

      skip: (page - 1) * pageSize,
      take: pageSize,
    }),

    prisma.inquiries.count({ where }),
  ])

  return {
    data: records.map(serializeInquiry),

    meta: {
      current_page: page,
      total_pages: Math.ceil(total / pageSize),
      total_records: total,
      limit: pageSize,
    },
  }
}

// ========================================
// GET INQUIRY DETAIL
// ========================================

export const getInquiryById = async (
  actor: Actor,
  id: bigint,
): Promise<Inquiry> => {
  const inquiry = await findAccessibleInquiry(
    actor,
    id,
  )

  return serializeInquiry(inquiry)
}

export const getInquiryMessages = async (
  actor: Actor,
  id: bigint,
): Promise<InquiryMessagesResponse> => {
  await findAccessibleInquiry(actor, id)

  const messages = await prisma.inquiry_messages.findMany({
    where: {
      inquiry_id: id,
    },
    include: inquiryMessageInclude,
    orderBy: [
      { created_at: 'asc' },
      { id: 'asc' },
    ],
  })

  const userIds = [
    ...new Set(
      messages.map((message) =>
        Number(message.user_id),
      ),
    ),
  ]

  const users = await prisma.user.findMany({
    where: {
      id: {
        in: userIds,
      },
    },
    select: {
      id: true,
      name: true,
      role: {
        select: {
          name: true,
        },
      },
    },
  })

  const userMap = new Map(
    users.map((user) => [
      String(user.id),
      user,
    ]),
  )

  return {
    data: messages.map((message) =>
      serializeInquiryMessage(
        message,
        userMap.get(String(message.user_id)),
      ),
    ),
  }
}

// ========================================
// RESPOND INQUIRY
// ========================================

export const respondInquiry = async (
  actor: Actor,
  id: bigint,
  payload: RespondInquiryInput,
): Promise<Inquiry> => {
  if (!isAdmin(actor) && !isSales(actor)) {
    throw new InquiryError(
      403,
      'Anda tidak dapat merespons inquiry',
    )
  }

  const result = await prisma.$transaction(async (tx) => {
    const inquiry = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    if (inquiry.status !== 'pending') {
      throw new InquiryError(
        409,
        'Inquiry sudah diproses',
      )
    }

    const itemIds = new Set(
      inquiry.items.map((item) => String(item.id)),
    )

    for (const item of payload.items ?? []) {
      if (!itemIds.has(item.id)) {
        throw new InquiryError(
          400,
          'Produk tidak termasuk dalam inquiry ini',
        )
      }
    }

    const updatedStatus = await tx.inquiries.updateMany({
      where: {
        AND: [
          {
            id,
            status: 'pending',
          },
          buildAccessWhere(actor),
        ],
      },
      data: {
        status: 'responded',
        sales_notes: payload.salesNotes?.trim() || null,
        responded_by: getActorId(actor),
        responded_at: new Date(),
        updated_at: new Date(),
      },
    })

    if (updatedStatus.count !== 1) {
      throw new InquiryError(
        409,
        'Inquiry sudah diproses oleh pengguna lain',
      )
    }

    for (const item of payload.items ?? []) {
      await tx.inquiry_items.updateMany({
        where: {
          id: BigInt(item.id),
          inquiry_id: id,
        },
        data: {
          offered_price: item.offeredPrice,
          updated_at: new Date(),
        },
      })
    }

    const updated = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    const notifications = await notifyInquiry(
      tx,
      updated,
      'inquiry_responded',
    )

    return {
      data: serializeInquiry(updated),
      notifications,
    }
  })

  // Transaction berhasil commit.
  // WebSocket emit akan ditambahkan di sini.
  emitInquiryNotifications(result.notifications)
  return result.data
}

// ========================================
// CLOSE INQUIRY
// ========================================

export const closeInquiry = async (
  actor: Actor,
  id: bigint,
): Promise<Inquiry> => {
  return prisma.$transaction(async (tx) => {
    const inquiry = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    if (inquiry.status !== 'responded') {
      throw new InquiryError(
        409,
        'Inquiry belum mendapatkan respons',
      )
    }

    const result = await tx.inquiries.updateMany({
      where: {
        AND: [
          {
            id,
            status: 'responded',
          },
          buildAccessWhere(actor),
        ],
      },

      data: {
        status: 'closed',
        closed_at: new Date(),
        updated_at: new Date(),
      },
    })

    if (result.count !== 1) {
      throw new InquiryError(
        409,
        'Status inquiry sudah berubah',
      )
    }

    const updated = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    return serializeInquiry(updated)
  })
}

// ========================================
// CANCEL INQUIRY
// ========================================

export const cancelInquiry = async (
  actor: Actor,
  id: bigint,
): Promise<Inquiry> => {
  if (!isCustomer(actor)) {
    throw new InquiryError(
      403,
      'Hanya customer yang dapat membatalkan inquiry',
    )
  }

  return prisma.$transaction(async (tx) => {
    const inquiry = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    if (inquiry.status !== 'pending') {
      throw new InquiryError(
        409,
        'Inquiry yang sudah diproses tidak dapat dibatalkan',
      )
    }

    const result = await tx.inquiries.updateMany({
      where: {
        AND: [
          {
            id,
            status: 'pending',
          },
          buildAccessWhere(actor),
        ],
      },

      data: {
        status: 'cancelled',
        updated_at: new Date(),
      },
    })

    if (result.count !== 1) {
      throw new InquiryError(
        409,
        'Status inquiry sudah berubah',
      )
    }

    const updated = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    return serializeInquiry(updated)
  })
}

export const addInquiryMessage = async (
  actor: Actor,
  id: bigint,
  input: CreateInquiryMessageInput,
): Promise<InquiryMessage> => {
  const message = input.message.trim()
  const items = input.items ?? []
  const actorId = getActorId(actor)
  const customerActor = isCustomer(actor)

  ensureSupportedRole(actor)

  if (!message || message.length > 2000) {
    throw new InquiryError(
      400,
      'Pesan harus berisi 1–2000 karakter',
    )
  }

  if (items.length > 50) {
    throw new InquiryError(
      400,
      'Maksimal 50 produk dalam satu pesan',
    )
  }

  const result = await prisma.$transaction(async (tx) => {
    const inquiry = await findAccessibleInquiry(
      actor,
      id,
      tx,
    )

    if (
      inquiry.status !== 'pending' &&
      inquiry.status !== 'responded'
    ) {
      throw new InquiryError(
        409,
        'Percakapan inquiry sudah tidak aktif',
      )
    }

    const inquiryItemMap = new Map(
      inquiry.items.map((item) => [
        String(item.id),
        item,
      ]),
    )

    const usedItemIds = new Set<string>()

    // Validasi produk dan harga
    const messageItems = items.map((item) => {
      const inquiryItem = inquiryItemMap.get(
        item.inquiryItemId,
      )

      if (!inquiryItem) {
        throw new InquiryError(
          400,
          'Produk tidak termasuk dalam inquiry ini',
        )
      }

      if (usedItemIds.has(item.inquiryItemId)) {
        throw new InquiryError(
          400,
          'Produk duplikat dalam satu pesan',
        )
      }

      usedItemIds.add(item.inquiryItemId)

      const requestedPrice = item.requestedPrice ?? null
      const offeredPrice = item.offeredPrice ?? null
      const quantity = item.quantity ?? null

      if (customerActor && offeredPrice != null) {
        throw new InquiryError(
          403,
          'Customer tidak dapat memberikan penawaran harga',
        )
      }

      if (!customerActor && requestedPrice != null) {
        throw new InquiryError(
          403,
          'Sales tidak dapat mengubah harga permintaan customer',
        )
      }

      if (
        requestedPrice != null &&
        (
          !Number.isFinite(requestedPrice) ||
          requestedPrice < 0 ||
          requestedPrice >= 1e13
        )
      ) {
        throw new InquiryError(
          400,
          'Harga permintaan tidak valid',
        )
      }

      if (
        offeredPrice != null &&
        (
          !Number.isFinite(offeredPrice) ||
          offeredPrice < 0 ||
          offeredPrice >= 1e13
        )
      ) {
        throw new InquiryError(
          400,
          'Harga penawaran tidak valid',
        )
      }

      if (
        quantity != null &&
        (
          !Number.isFinite(quantity) ||
          quantity < 0.000001 ||
          quantity >= 1e13
        )
      ) {
        throw new InquiryError(
          400,
          'Quantity tidak valid',
        )
      }

      if (
        requestedPrice == null &&
        offeredPrice == null &&
        quantity == null
      ) {
        throw new InquiryError(
          400,
          'Detail produk dalam pesan tidak boleh kosong',
        )
      }

      return {
        inquiry_item_id: inquiryItem.id,
        requested_price: requestedPrice,
        offered_price: offeredPrice,
        quantity,
      }
    })

    const now = new Date()

    const isFirstResponse =
      !customerActor &&
      inquiry.status === 'pending'

    // Update inquiry induk sekaligus validasi status
    const updated = await tx.inquiries.updateMany({
      where: {
        AND: [
          {
            id,
            status: inquiry.status,
          },
          buildAccessWhere(actor),
        ],
      },
      data: {
        updated_at: now,

        ...(isFirstResponse
          ? {
            status: 'responded',
            responded_by: actorId,
            responded_at: now,
          }
          : {}),
      },
    })

    if (updated.count !== 1) {
      throw new InquiryError(
        409,
        'Status inquiry sudah berubah',
      )
    }

    // Update ringkasan harga produk
    for (const item of messageItems) {
      const updatedItem = await tx.inquiry_items.updateMany({
        where: {
          id: item.inquiry_item_id,
          inquiry_id: id,
        },
        data: {
          ...(item.requested_price != null
            ? {
              requested_price: item.requested_price,
            }
            : {}),

          ...(item.offered_price != null
            ? {
              offered_price: item.offered_price,
            }
            : {}),

          ...(item.quantity != null
            ? {
              quantity: item.quantity,
            }
            : {}),

          updated_at: now,
        },
      })

      if (updatedItem.count !== 1) {
        throw new InquiryError(
          409,
          'Produk inquiry sudah berubah',
        )
      }
    }

    // Simpan pesan beserta snapshot negosiasi
    const record = await tx.inquiry_messages.create({
      data: {
        inquiry_id: id,
        user_id: actorId,
        message,
        created_at: now,

        items: {
          create: messageItems,
        },
      },
      include: inquiryMessageInclude,
    })

    const sender = await tx.user.findUnique({
      where: {
        id: Number(actorId),
      },
      select: {
        name: true,
        role: {
          select: {
            name: true,
          },
        },
      },
    })

    const notifications = await notifyInquiryMessage(
      tx,
      inquiry,
      actor,
    )

    const audience = await getInquiryAudience(
      tx,
      inquiry,
    )

    return {
      data: serializeInquiryMessage(record, sender),
      notifications,
      audience,
    }
  })

  // Emit setelah transaksi berhasil commit
  emitInquiryNotifications(result.notifications)

  ws.emitInquiryUpdated(
    result.audience,
    String(id),
    'message_added',
  )

  return result.data
}