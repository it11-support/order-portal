import { CustomersWhereInput } from '@/generated/prisma/models'
import { parsePagination, prisma, searchWithFallback } from '@utils'
import { Response } from 'express'
import { DEFAULT_LIMIT } from '@repo/shared'
import { AuthenticatedRequest } from '@auth'
import {
  decryptCustomerPassword,
  encryptCustomerPassword,
  generateCustomerPassword,
  hashCustomerPassword,
} from '@/utils/customer-password'
import {
  getCustomerAccount,
  getCustomerRole,
  getEligibleCustomer,
  prepareCustomerCredentials,
  saveCustomerLogin,
} from '@/services/customer-login'
import { CustomerLoginError } from '@/services/customer-login/validation'
import { getCustomerActivity, suggestCustomers } from '@/services'
import { ws } from '@/services/websocket'


const canManageCustomerLogin = (
  req: AuthenticatedRequest,
  customer: { SlpCode: number | null },
): boolean => {
  const role = req.user?.role.name

  if (role === 'admin') return true

  return (
    role === 'sales_admin' &&
    req.user?.slpCode != null &&
    req.user.slpCode === customer.SlpCode
  )
}

export const disableCustomerLogin = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  const cardCode = String(req.params.cardCode ?? '').trim()

  if (!cardCode) {
    res.status(400).json({
      message: 'CardCode tidak valid.',
    })
    return
  }

  const customer = await prisma.customers.findUnique({
    where: { CardCode: cardCode },
    select: {
      id: true,
      SlpCode: true,
      user: {
        select: { id: true },
      },
    },
  })

  if (!customer) {
    res.status(404).json({
      message: 'Pelanggan tidak ditemukan.',
    })
    return
  }

  if (!canManageCustomerLogin(req, customer)) {
    res.status(403).json({
      message: 'Akses pelanggan ditolak.',
    })
    return
  }

  await prisma.user.updateMany({
    where: {
      customerId: customer.id,
      isActive: true,
    },
    data: {
      isActive: false,
      authVersion: {
        increment: 1,
      },
    },
  })

  if (customer.user) {
    ws.disconnectUser(customer.user.id)
  }

  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json({
    data: { hasLogin: false },
  })
}

export const enableCustomerLogin = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const cardCode = String(req.params.cardCode ?? '').trim()

  if (!cardCode) {
    res.status(400).json({ message: 'CardCode tidak valid.' })
    return
  }

  try {
    const customer = await getEligibleCustomer(cardCode)

    if (!canManageCustomerLogin(req, customer)) {
      res.status(403).json({
        message: 'Akses pelanggan ditolak.',
      })
      return
    }

    const account = await getCustomerAccount(customer)
    const role = await getCustomerRole()

    const credentials = prepareCustomerCredentials(account.existingUser)

    await saveCustomerLogin({
      customer,
      roleId: role.id,
      existingUser: account.existingUser,
      credentials,
    })

    if (account.existingUser) {
      ws.disconnectUser(account.existingUser.id)
    }

    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json({
      data: {
        username: customer.CardCode,
        password: credentials.password,
      },
    })
  } catch (error) {
    if (error instanceof CustomerLoginError) {
      res.status(error.statusCode).json({
        message: error.message,
      })
      return
    }

    throw error
  }
}

export const resetCustomerPassword = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  const cardCode = String(req.params.cardCode ?? '').trim()

  if (!cardCode) {
    res.status(400).json({
      message: 'CardCode tidak valid.',
    })
    return
  }

  const customer = await prisma.customers.findUnique({
    where: { CardCode: cardCode },
    select: {
      id: true,
      CardCode: true,
      NonActive: true,
      SlpCode: true,
    },
  })

  if (!customer) {
    res.status(404).json({
      message: 'Pelanggan tidak ditemukan.',
    })
    return
  }

  if (!canManageCustomerLogin(req, customer)) {
    res.status(403).json({
      message: 'Akses pelanggan ditolak.',
    })
    return
  }

  if (customer.NonActive === 'Y' || !customer.CardCode) {
    res.status(400).json({
      message: 'Login pelanggan harus aktif dan memiliki CardCode.',
    })
    return
  }

  const user = await prisma.user.findFirst({
    where: {
      customerId: customer.id,
      isActive: true,
    },
    select: {
      id: true,
      username: true,
      authVersion: true,
    },
  })

  if (!user) {
    res.status(409).json({
      message: 'Login pelanggan belum diaktifkan.',
    })
    return
  }

  const password = generateCustomerPassword()

  const result = await prisma.user.updateMany({
    where: {
      id: user.id,
      isActive: true,
      authVersion: user.authVersion,
    },
    data: {
      password: await hashCustomerPassword(password),
      encryptedPassword: encryptCustomerPassword(password),
      authVersion: {
        increment: 1,
      },
    },
  })

  if (result.count !== 1) {
    res.status(409).json({
      message: 'Akun pelanggan telah berubah. Silakan coba kembali.',
    })
    return
  }

  ws.disconnectUser(user.id)

  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json({
    data: {
      username: user.username,
      password,
    },
  })
}

export const getCustomers = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  const { page, pageSize: limit, skip } = parsePagination(
    req.query.page,
    req.query.limit,
    DEFAULT_LIMIT,
    DEFAULT_LIMIT,
  )

  const search =
    typeof req.query.search === 'string'
      ? req.query.search.trim()
      : ''

  const role = req.user?.role.name
  const slpCode = req.user?.slpCode
  const isAdmin = role === 'admin'

  res.setHeader('Cache-Control', 'no-store')

  if (role === 'sales_admin' && slpCode == null) {
    res.status(403).json({
      message: 'Akun sales belum memiliki SlpCode. Hubungi admin.',
    })
    return
  }

  const accessWhere: CustomersWhereInput = {
    NonActive: { not: 'Y' },

    ...(role === 'sales_admin'
      ? { SlpCode: slpCode as number }
      : {}),

    ...(role === 'customer'
      ? {
        id: BigInt(String(req.user?.customerId ?? -1)),
      }
      : {}),
  }

  const where: CustomersWhereInput = {
    ...accessWhere,
    NOT: {
      CardCode: {
        startsWith: 'K',
        mode: 'insensitive'
      }
    },
    ...(search
      ? {
        OR: [
          { CardCode: { contains: search, mode: 'insensitive' } },
          { CardName: { contains: search, mode: 'insensitive' } },
          { CntctPrsn: { contains: search, mode: 'insensitive' } },
          { Phone1: { contains: search, mode: 'insensitive' } },
          { Cellular: { contains: search, mode: 'insensitive' } },
          { Address: { contains: search, mode: 'insensitive' } },
          { City: { contains: search, mode: 'insensitive' } },
        ],
      }
      : {}),
  }

  const { data: customerKeys, suggestions } =
    await searchWithFallback({
      keyword: search,

      search: () =>
        prisma.customers.findMany({
          where,
          select: {
            id: true,
            CardCode: true,
            CardName: true,
          },
        }),

      suggest: () =>
        suggestCustomers({
          keyword: search,
          role,
          slpCode,
          customerId: req.user?.customerId,
        }),
    })

  const total = customerKeys.length

  const pagination = {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  }

  if (skip >= total) {
    res.status(200).json({
      data: [],
      suggestions,
      pagination,
    })
    return
  }

  let paginatedIds: bigint[]

  if (total === 1) {
    paginatedIds = customerKeys.map(({ id }) => id)
  } else {
    const activityMap = await getCustomerActivity()

    const rankedCustomers = customerKeys.map((customer) => ({
      id: customer.id,
      name: customer.CardName ?? '',
      lastDate: customer.CardCode
        ? activityMap.get(customer.CardCode)?.lastDate ?? 0
        : 0,
    }))

    rankedCustomers.sort(
      (a, b) =>
        b.lastDate - a.lastDate ||
        a.name.localeCompare(b.name) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    )

    paginatedIds = rankedCustomers
      .slice(skip, skip + limit)
      .map(({ id }) => id)
  }

  const customers = await prisma.customers.findMany({
    where: {
      AND: [
        accessWhere,
        { id: { in: paginatedIds } },
      ],
    },
    include: {
      Subgroup: true,
      user: {
        select: {
          isActive: true,
          username: isAdmin,
          encryptedPassword: isAdmin,
        },
      },
    },
  })

  const customerMap = new Map(
    customers.map((customer) => [customer.id, customer]),
  )

  const data = paginatedIds.flatMap((id) => {
    const record = customerMap.get(id)

    if (!record) return []

    const { user, ...customer } = record

    const hasLogin = Boolean(user?.isActive)

    return [
      {
        ...customer,
        hasLogin,

        ...(isAdmin
          ? {
            loginUsername: user?.username ?? null,
            loginPassword:
              hasLogin && user?.encryptedPassword
                ? decryptCustomerPassword(user.encryptedPassword)
                : null,
          }
          : {}),
      },
    ]
  })

  res.status(200).json({
    data,
    suggestions,
    pagination,
  })
}

export const getCustomerStats = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  const role = req.user?.role.name
  const slpCode = req.user?.slpCode

  const where: CustomersWhereInput = {}

  const empty = {
    total: 0,
    active: 0,
    inactive: 0,
    withLogin: 0,
  }

  if (role === 'sales_admin') {
    if (slpCode == null) {
      res.status(200).json({ data: empty })
      return
    }

    where.SlpCode = slpCode
  } else if (role === 'customer') {
    const ownId = req.user?.customerId

    if (ownId == null) {
      res.status(200).json({ data: empty })
      return
    }

    where.id = BigInt(String(ownId))
  } else if (role !== 'admin') {
    res.status(403).json({ message: 'Akses ditolak.' })
    return
  }

  const [total, inactive, withLogin] = await Promise.all([
    prisma.customers.count({ where }),

    prisma.customers.count({
      where: {
        ...where,
        NonActive: 'Y',
      },
    }),

    prisma.customers.count({
      where: {
        ...where,
        user: {
          is: {
            isActive: true,            
          },
        },
      },
    }),
  ])

  res.status(200).json({
    data: {
      total,
      active: total - inactive,
      inactive,
      withLogin,
    },
  })
}