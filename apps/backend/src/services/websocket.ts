import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import { verifyAccessToken } from '@/utils/jwt'
import { prisma } from '@/utils'
import { staffRecipientsFor } from './audience'
import { InquiryAction } from '@repo/shared'

export interface WSEventPayload {
  type: string
  data: Record<string, unknown>
  timestamp: string
  userId?: number
}

interface AuthenticatedSocket extends Socket {
  userId?: number
  userRole?: string
  customerId?: string
  authVersion?: number
  expiresAt?: number
  sessionId?: string
}

class WebSocketService {
  private io: Server | null = null
  private userSockets: Map<number, Set<string>> = new Map()

  initialize(httpServer: HttpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    })

    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token =
          socket.handshake.auth.token ??
          socket.handshake.headers.authorization?.replace('Bearer ', '')
        if (typeof token !== 'string' || !token) {
          console.log('[WS Auth] No token provided')
          return next(new Error('Authentication required'))
        }
        const payload = verifyAccessToken(token)
        if (!payload) {
          console.log('[WS Auth] Invalid token')
          return next(new Error('Invalid token'))
        }
        const session = await prisma.userSession.findFirst({
          where: {
            id: payload.sessionId,
            userId: payload.userId,
            authVersion: payload.authVersion,
            revokedAt: null,
            expiresAt: {
              gt: new Date(),
            },
            user: {
              isActive: true,
              authVersion: payload.authVersion,
            },
          },
          select: {
            id: true,
            expiresAt: true,
            user: {
              select: {
                id: true,
                customerId: true,
                role: {
                  select: { name: true },
                },
              },
            },
          },
        })

        if (!session) {
          return next(new Error('Invalid or expired session'))
        }

        socket.userId = session.user.id
        socket.userRole = session.user.role.name
        socket.customerId = session.user.customerId?.toString()
        socket.authVersion = payload.authVersion
        socket.sessionId = session.id
        socket.expiresAt = Math.min(
          payload.expiresAt,
          session.expiresAt.getTime(),
        )

        next()
      } catch (e) {
        console.log('[WS Auth] Error:', e)
        next(new Error('Authentication failed'))
      }
    })

    this.io.on('connection', (socket: AuthenticatedSocket) => {
      const userId = socket.userId

      if (userId === undefined) {
        socket.disconnect(true)
        return
      }

      this.registerUserSocket(userId, socket.id)

      socket.on('disconnect', () => {
        this.unregisterUserSocket(userId, socket.id)
      })
    })

    return this.io
  }

  private registerUserSocket(userId: number, socketId: string) {
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set())
    }
    this.userSockets.get(userId)!.add(socketId)
  }

  private unregisterUserSocket(userId: number, socketId: string) {
    const sockets = this.userSockets.get(userId)
    if (sockets) {
      sockets.delete(socketId)
      if (sockets.size === 0) {
        this.userSockets.delete(userId)
      }
    }
  }

  private async emitToUser(
    userId: number,
    event: string,
    payload: WSEventPayload,
  ) {
    const io = this.io
    const socketIds = this.userSockets.get(userId)

    if (!io || !socketIds?.size) return

    try {
      const sockets = [...socketIds]
        .map(
          (id) =>
            io.sockets.sockets.get(id) as
            | AuthenticatedSocket
            | undefined,
        )
        .filter(
          (socket): socket is AuthenticatedSocket =>
            socket !== undefined,
        )

      const sessionIds = sockets.flatMap((socket) =>
        socket.sessionId ? [socket.sessionId] : [],
      )

      const sessions = await prisma.userSession.findMany({
        where: {
          id: {
            in: sessionIds,
          },
          userId,
          revokedAt: null,
          expiresAt: {
            gt: new Date(),
          },
          user: {
            isActive: true,
          },
        },
        select: {
          id: true,
          authVersion: true,
          user: {
            select: {
              authVersion: true,
            },
          },
        },
      })

      const validSessions = new Map(
        sessions
          .filter(
            (session) =>
              session.authVersion === session.user.authVersion,
          )
          .map((session) => [
            session.id,
            session.authVersion,
          ]),
      )

      for (const socket of sockets) {
        const version = socket.sessionId
          ? validSessions.get(socket.sessionId)
          : undefined

        if (
          version === undefined ||
          socket.authVersion !== version ||
          (socket.expiresAt ?? 0) <= Date.now()
        ) {
          socket.disconnect(true)
          continue
        }

        socket.emit(event, payload)
      }
    } catch {
      console.error('[WS] Session validation failed')
    }
  }

  private async emitToStaff(
    customerId: string,
    event: string,
    payload: WSEventPayload,
  ) {
    if (!this.io || !this.userSockets.size) return

    try {
      const customer = await prisma.customers.findUnique({
        where: {
          id: BigInt(customerId),
        },
        select: {
          SlpCode: true,
        },
      })

      if (!customer) return

      const recipients = await staffRecipientsFor(customer)

      await Promise.all(
        recipients.map(({ id }) =>
          this.emitToUser(id, event, payload),
        ),
      )
    } catch {
      console.error('[WS] Staff notification failed')
    }
  }

  private async emitToCustomer(
    customerId: string,
    event: string,
    payload: WSEventPayload,
  ) {
    if (!this.io || !this.userSockets.size) return

    try {
      const user = await prisma.user.findFirst({
        where: {
          customerId: BigInt(customerId),
          isActive: true,
        },
        select: {
          id: true,
        },
      })

      if (!user) return

      await this.emitToUser(user.id, event, payload)
    } catch {
      console.error('[WS] Customer notification failed')
    }
  }

  emitOrderCreated(
    orderId: string,
    customerId: string,
    customerName: string,
    items: Array<{
      itemCode: string
      productName: string
      qty?: number
      price?: number
      total?: number
    }>,
    totalAmount: number,
  ) {
    const payload: WSEventPayload = {
      type: 'order.created',
      data: {
        orderId,
        customerId,
        customerName,
        items,
        totalAmount,
      },
      timestamp: new Date().toISOString(),
    }

    void this.emitToStaff(
      customerId,
      'notification',
      payload,
    )
  }

  emitOrderStatusChanged(
    orderId: string,
    customerId: string,
    oldStatus: string,
    newStatus: string,
    salesNotes?: string,
  ) {
    const payload: WSEventPayload = {
      type: 'order.status_changed',
      data: {
        orderId,
        customerId,
        oldStatus,
        newStatus,
        salesNotes,
      },
      timestamp: new Date().toISOString(),
    }

    void this.emitToStaff(customerId, 'notification', payload)
    void this.emitToCustomer(customerId, 'notification', payload)
  }


  /**
   * The SAP document behind a portal order moved. The status may have changed,
   * but the event is sent even when only the document reference was filled in,
   * so the UI never has to guess whether its copy is current.
   */
  emitOrderSapSynced(orderId: string, customerId: string, sap: { [key: string]: unknown }) {
    const payload: WSEventPayload = {
      type: 'order.sap_synced',
      data: { orderId, customerId, sap },
      timestamp: new Date().toISOString(),
    }
    void this.emitToStaff(customerId, 'notification', payload)
    void this.emitToCustomer(customerId, 'notification', payload)
  }

  emitPriceIncreased(
    customerId: string,
    changes: Array<{
      itemCode: string
      itemName: string
      oldPrice: number
      newPrice: number
      changePct: number
    }>,
  ) {
    if (!changes.length) return
    const payload: WSEventPayload = {
      type: 'price.increased',
      data: { customerId, changes },
      timestamp: new Date().toISOString(),
    }
    void this.emitToCustomer(
      customerId,
      'notification',
      payload,
    )
    void this.emitToStaff(
      customerId,
      'notification',
      payload,
    )
  }

  emitNotificationCreated(notification: {
    id: string
    userId: number
    title: string
    message: string
    type: string
    relatedId: string | null
    kind?: string | null
    read: boolean
    dismissed: boolean
    createdAt: Date
  }) {
    const payload: WSEventPayload = {
      type: 'notification.created',
      data: notification,
      timestamp: new Date().toISOString(),
      userId: notification.userId,
    }

    void this.emitToUser(
      notification.userId,
      'notification',
      payload,
    )
  }

  emitInquiryUpdated(
    userIds: number[],
    inquiryId: string,
    action: InquiryAction,
  ) {
    const timestamp = new Date().toISOString()

    for (const userId of new Set(userIds)) {
      const payload: WSEventPayload = {
        type: 'inquiry.updated',
        data: {
          inquiryId,
          action,
        },
        timestamp,
        userId,
      }

      void this.emitToUser(
        userId,
        'notification',
        payload,
      )
    }
  }


  emitNotificationRead(notificationId: string, userId: number) {
    const payload: WSEventPayload = {
      type: 'notification.read',
      data: { notificationId },
      timestamp: new Date().toISOString(),
      userId,
    }
    void this.emitToUser(userId, 'notification', payload)
  }

  emitAllNotificationsRead(userId: number) {
    const payload: WSEventPayload = {
      type: 'notification.read_all',
      data: {},
      timestamp: new Date().toISOString(),
      userId,
    }

    void this.emitToUser(userId, 'notification', payload)
  }

  emitNotificationDismissed(notificationId: string, userId: number) {
    const payload: WSEventPayload = {
      type: 'notification.dismissed',
      data: { notificationId },
      timestamp: new Date().toISOString(),
      userId,
    }
    void this.emitToUser(userId, 'notification', payload)
  }

  getConnectedUsersCount(): number {
    return this.userSockets.size
  }

  getUserSocketCount(userId: number): number {
    return this.userSockets.get(userId)?.size ?? 0
  }

  disconnectUser(userId: number) {
    const sockets = this.userSockets.get(userId)

    if (!sockets || !this.io) return

    for (const socketId of [...sockets]) {
      this.io.sockets.sockets
        .get(socketId)
        ?.disconnect(true)
    }
  }

  disconnectSession(sessionId: string) {
    if (!this.io) return

    for (const socket of this.io.sockets.sockets.values()) {
      const authenticatedSocket =
        socket as AuthenticatedSocket

      if (authenticatedSocket.sessionId === sessionId) {
        socket.disconnect(true)
      }
    }
  }
}

export const ws = new WebSocketService()
