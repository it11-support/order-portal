import type { Response } from 'express'
import type { AuthenticatedRequest } from '@auth'
import { prisma } from '@utils'
import { ws } from '@/services/websocket'

const sessionSelect = {
  id: true,
  authVersion: true,
  userAgent: true,
  ipAddress: true,
  createdAt: true,
  expiresAt: true,
  revokedAt: true,
} as const

type SessionRow = {
  id: string
  authVersion: number
  userAgent: string | null
  ipAddress: string | null
  createdAt: Date
  expiresAt: Date
  revokedAt: Date | null
}

const getSessionStatus = (
  session: SessionRow,
  authVersion: number,
) => {
  if (
    session.revokedAt ||
    session.authVersion !== authVersion
  ) {
    return 'revoked' as const
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    return 'expired' as const
  }

  return 'active' as const
}

const serializeSession = (
  session: SessionRow,
  authVersion: number,
  currentSessionId?: string,
) => ({
  id: session.id,
  userAgent: session.userAgent,
  ipAddress: session.ipAddress,
  createdAt: session.createdAt,
  expiresAt: session.expiresAt,
  revokedAt: session.revokedAt,
  status: getSessionStatus(session, authVersion),
  isCurrent: session.id === currentSessionId,
})

const getSessionIdentity = (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const userId = Number(req.user?.id)

  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0 ||
    !req.sessionId
  ) {
    res.status(401).json({
      message: 'Tidak terautentikasi.',
    })
    return null
  }

  return {
    userId,
    sessionId: req.sessionId,
  }
}

export const getSessions = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const identity = getSessionIdentity(req, res)
  if (!identity) return

  const user = await prisma.user.findUnique({
    where: { id: identity.userId },
    select: {
      authVersion: true,
      isActive: true,
    },
  })

  if (!user?.isActive) {
    return res.status(401).json({
      message: 'Akun tidak aktif.',
    })
  }

  const sessions = await prisma.userSession.findMany({
    where: {
      userId: identity.userId,
      authVersion: user.authVersion,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    select: sessionSelect,
    orderBy: {
      createdAt: 'desc',
    },
    take: 15,
  })

  res.setHeader('Cache-Control', 'no-store')

  return res.json({
    data: sessions.map((session) =>
      serializeSession(
        session,
        user.authVersion,
        identity.sessionId,
      ),
    ),
  })
}

export const getLoginHistory = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const identity = getSessionIdentity(req, res)
  if (!identity) return

  const user = await prisma.user.findUnique({
    where: { id: identity.userId },
    select: {
      authVersion: true,
      isActive: true,
    },
  })

  if (!user?.isActive) {
    return res.status(401).json({
      message: 'Akun tidak aktif.',
    })
  }

  const sessions = await prisma.userSession.findMany({
    where: {
      userId: identity.userId,
    },
    select: sessionSelect,
    orderBy: {
      createdAt: 'desc',
    },
    take: 20,
  })

  res.setHeader('Cache-Control', 'no-store')

  return res.json({
    data: sessions.map((session) =>
      serializeSession(
        session,
        user.authVersion,
        identity.sessionId,
      ),
    ),
  })
}

export const revokeSession = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const identity = getSessionIdentity(req, res)
  if (!identity) return

  const sessionId = String(req.params.id ?? '')

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      sessionId,
    )
  ) {
    return res.status(400).json({
      message: 'ID sesi tidak valid.',
    })
  }

  const result = await prisma.userSession.updateMany({
    where: {
      id: sessionId,
      userId: identity.userId,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    data: {
      revokedAt: new Date(),
    },
  })

  if (result.count !== 1) {
    return res.status(404).json({
      message: 'Sesi tidak ditemukan atau sudah berakhir.',
    })
  }

  ws.disconnectSession(sessionId)

  return res.json({
    message: 'Sesi berhasil dicabut.',
    isCurrent: sessionId === identity.sessionId,
  })
}

export const logout = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const identity = getSessionIdentity(req, res)
  if (!identity) return

  await prisma.userSession.updateMany({
    where: {
      id: identity.sessionId,
      userId: identity.userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  })

  ws.disconnectSession(identity.sessionId)

  return res.status(204).send()
}

export const logoutAll = async (
  req: AuthenticatedRequest,
  res: Response,
) => {
  const identity = getSessionIdentity(req, res)
  if (!identity) return

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: {
        id: identity.userId,
      },
      data: {
        authVersion: {
          increment: 1,
        },
      },
      select: {
        authVersion: true,
      },
    })

    await tx.userSession.updateMany({
      where: {
        userId: identity.userId,
        authVersion: user.authVersion - 1,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      data: {
        revokedAt: new Date(),
      },
    })
  })

  ws.disconnectUser(identity.userId)

  return res.status(204).send()
}