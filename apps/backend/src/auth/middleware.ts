import { Request, Response, NextFunction } from 'express'
import type { User } from '@repo/shared'
import dotenv from 'dotenv'
import jwt from 'jsonwebtoken'
import { IntegrationClaims } from './integration'
import { prisma } from '@/utils'

dotenv.config()

if (!process.env.JWT_SECRET) {
  throw new Error('FATAL ERROR: JWT_SECRET is not defined')
}

const JWT_SECRET = process.env.JWT_SECRET

export interface AuthenticatedRequest extends Request {
  user?: User
  integration?: IntegrationClaims
  sessionId?: string
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({
      message: 'Akses ditolak. Token tidak valid.',
    })
    return
  }

  const token = authHeader.slice(7)

  let decoded: User & {
    authVersion: number
    sessionId: string
  }

  try {
    decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
    }) as User & {
      authVersion: number
      sessionId: string
    }
  } catch {
    res.status(401).json({
      message: 'Token kedaluwarsa atau tidak valid.',
    })
    return
  }

  const userId = Number(decoded.id)

  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0 ||
    !Number.isSafeInteger(decoded.authVersion) ||
    decoded.authVersion < 0 ||
    typeof decoded.sessionId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      decoded.sessionId,
    )
  ) {
    res.status(401).json({
      message: 'Token tidak valid.',
    })
    return
  }

  try {
    const session = await prisma.userSession.findFirst({
      where: {
        id: decoded.sessionId,
        userId,
        authVersion: decoded.authVersion,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
        user: {
          isActive: true,
          authVersion: decoded.authVersion,
        },
      },
      select: {
        id: true,
      },
    })

    if (!session) {
      res.status(401).json({
        message: 'Sesi telah berakhir. Silakan login kembali.',
      })
      return
    }

    req.user = decoded
    req.sessionId = session.id

    next()
  } catch {
    res.status(503).json({
      message: 'Autentikasi sementara tidak tersedia.',
    })
  }
}

export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    res.status(401).json({ message: 'Tidak terautentikasi.' })
    return
  }

  // Pengecekan role menggunakan properti dari @repo/shared
  if (req.user.role.name !== 'admin') {
    res.status(403).json({ message: 'Akses ditolak. Khusus untuk Admin.' })
    return
  }

  next()
}

export const requireSalesAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || !['admin', 'sales_admin'].includes(req.user.role.name)) {
    res.status(403).json({ message: 'Akses khusus admin dan sales admin.' })
    return
  }
  next()
}
