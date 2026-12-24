import jwt from 'jsonwebtoken'
import { AuthenticatedRequest } from './middleware'
import { NextFunction, Response } from 'express'
import { prisma } from '@/utils'
import { requireAuth } from './middleware'

const INTEGRATION_SECRET = process.env.SALESHUB_INTEGRATION_SECRET

export type IntegrationScope =
  | 'sap:stock'
  | 'sap:price'
  | 'catalog:read'
  | 'customers:read'
  | 'order:create'
  | 'order:read'
  | 'products:read'

export interface IntegrationClaims {
  iss: string
  aud: string
  sub: string
  slpCode: number
  scope: IntegrationScope[]
  iat: number
  exp: number
}

export const verifyIntegrationToken = (
  token: string,
): IntegrationClaims => {
  if (!INTEGRATION_SECRET) {
    throw new Error('SALESHUB_INTEGRATION_SECRET is not configured')
  }

  const decoded = jwt.verify(token, INTEGRATION_SECRET, {
    algorithms: ['HS256'],
    issuer: 'saleshub',
    audience: 'order-portal',
    maxAge: '60s',
  })

  if (
    typeof decoded === 'string' ||
    typeof decoded.sub !== 'string' ||
    !decoded.sub.trim() ||
    !Number.isInteger(decoded.slpCode) ||
    !Array.isArray(decoded.scope) ||
    typeof decoded.iat !== 'number' ||
    typeof decoded.exp !== 'number'
  ) {
    throw new Error('Invalid integration token')
  }

  return decoded as IntegrationClaims
}

export const requireIntegrationAuth =
  (scope: IntegrationScope) =>
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ) => {
      const authHeader = req.headers.authorization

      if (!authHeader?.startsWith('Bearer ')) {
        res.status(401).json({ message: 'Missing integration token' })
        return
      }

      let claims: IntegrationClaims

      try {
        claims = verifyIntegrationToken(authHeader.slice(7))
      } catch {
        res.status(401).json({ message: 'Invalid integration token' })
        return
      }

      if (!claims.scope.includes(scope)) {
        res.status(403).json({ message: 'Insufficient scope' })
        return
      }

      try {
        const users = await prisma.user.findMany({
          where: {
            slpCode: claims.slpCode,
            isActive: true,
            role: {
              name: 'sales_admin',
            },
          },
          include: {
            role: true,
          },
          take: 2,
        })

        const user = users[0]

        if (!user || users.length !== 1) {
          res.status(403).json({
            message: 'Sales account not found or ambiguous',
          })
          return
        }

        req.user = {
          id: user.id,
          username: user.username,
          name: user.name,
          roleId: user.roleId,
          isActive: user.isActive,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          role: {
            id: user.role.id,
            name: 'sales_admin',
            createdAt: user.role.createdAt,
          },
          customerId: user.customerId,
          customer: null,
          slpCode: user.slpCode,
        }
      } catch (error) {
        console.error('Integration authentication failed:', error)

        res.status(500).json({
          message: 'Integration authentication failed',
        })
        return
      }

      req.integration = claims

      next()
    }

export const requireAuthOrIntegration =
  (scope: IntegrationScope) =>
    (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction,
    ) => {
      const token = req.headers.authorization?.slice(7)

      const decoded = token ? jwt.decode(token) : null

      if (
        decoded &&
        typeof decoded !== 'string' &&
        decoded.iss === 'saleshub'
      ) {
        return requireIntegrationAuth(scope)(req, res, next)
      }

      return requireAuth(req, res, next)
    }