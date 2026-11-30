import { Server as HttpServer } from 'http'
import { Server, Socket } from 'socket.io'
import { verifyAccessToken } from '@/utils/jwt'
import { prisma } from '@/utils'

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
        if (!token) {
          console.log('[WS Auth] No token provided')
          return next(new Error('Authentication required'))
        }
        const payload = verifyAccessToken(token)
        if (!payload) {
          console.log('[WS Auth] Invalid token')
          return next(new Error('Invalid token'))
        }
        const user = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, role: { select: { name: true } }, customerId: true, isActive: true },
        })

        if (!user) {
          console.log('[WS Auth] User not found')
          return next(new Error('User not found or inactive'))
        }
        if (!user.isActive) {
          console.log('[WS Auth] User not active')
          return next(new Error('User not found or inactive'))
        }
        socket.userId = user.id
        socket.userRole = user.role.name
        socket.customerId = user.customerId?.toString()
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

  private emitToUser(userId: number, event: string, payload: WSEventPayload) {
    const sockets = this.userSockets.get(userId)
    if (sockets && this.io) {
      sockets.forEach((socketId) => {
        this.io!.to(socketId).emit(event, payload)
      })
    }
  }

  private async emitToAdmins(
    event: string,
    payload: WSEventPayload,
  ) {
    if (!this.io || !this.userSockets.size) return

    const admins = await prisma.user.findMany({
      where: {
        id: {
          in: [...this.userSockets.keys()],
        },
        role: {
          name: {
            in: ['admin', 'sales_admin'],
          },
        },
        isActive: true,
      },
      select: {
        id: true,
      },
    })

    for (const admin of admins) {
      this.emitToUser(admin.id, event, payload)
    }
  }

  private async emitToCustomer(customerId: string, event: string, payload: WSEventPayload) {
    if (!this.io || !this.userSockets.size) return
    const user = await prisma.user.findFirst({
      where: { customerId: BigInt(customerId), isActive: true },
      select: { id: true },
    })
    if (user) {
      this.emitToUser(user.id, event, payload)
    }
  }

  emitOrderCreated(
    orderId: string,
    customerId: string,
    customerName: string,
    kind: 'order' | 'quote',
    items: Array<{
      productId: string
      productName: string
      qty?: number
      price?: number
      total?: number
    }>,
    totalAmount: number,
  ) {
    const payload: WSEventPayload = {
      type: kind === 'order' ? 'order.created' : 'quote.created',
      data: { orderId, customerId, customerName, kind, items, totalAmount },
      timestamp: new Date().toISOString(),
    }
    this.emitToAdmins('notification', payload)
  }

  emitOrderStatusChanged(
    orderId: string,
    customerId: string,
    oldStatus: string,
    newStatus: string,
    kind: 'order' | 'quote',
    salesNotes?: string,
  ) {
    const payload: WSEventPayload = {
      type: 'order.status_changed',
      data: { orderId, customerId, oldStatus, newStatus, kind, salesNotes },
      timestamp: new Date().toISOString(),
    }
    this.emitToAdmins('notification', payload)
    this.emitToCustomer(customerId, 'notification', payload)
  }

  emitFollowUpAdded(
    orderId: string,
    customerId: string,
    followUpNote: string,
    kind: 'order' | 'quote',
  ) {
    const payload: WSEventPayload = {
      type: kind === 'quote' ? 'quote.followup_added' : 'order.followup_added',
      data: { orderId, customerId, followUpNote, kind },
      timestamp: new Date().toISOString(),
    }
    this.emitToAdmins('notification', payload)
    this.emitToCustomer(customerId, 'notification', payload)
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
    this.emitToAdmins('notification', payload)
    this.emitToCustomer(customerId, 'notification', payload)
  }

  /**
   * Scoped to the customer's own sales person. Falls back to every staff
   * member only when the customer has no SlpCode, matching the read scope used
   * by the requests controller.
   */
  private async emitToCustomerSales(customerId: string, event: string, payload: WSEventPayload) {
    if (!this.io || !this.userSockets.size) return
    const customer = await prisma.customers.findUnique({
      where: { id: BigInt(customerId) },
      select: { SlpCode: true },
    })
    const sales = await prisma.user.findMany({
      where: {
        role: { name: { in: ['admin', 'sales_admin'] } },
        isActive: true,
        ...(customer?.SlpCode != null ? { slpCode: customer.SlpCode } : {}),
      },
      select: { id: true },
    })
    for (const user of sales) {
      this.emitToUser(user.id, event, payload)
    }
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
    this.emitToCustomer(customerId, 'notification', payload)
    this.emitToCustomerSales(customerId, 'notification', payload)
  }

  emitNotificationCreated(notification: {
    id: string
    userId: number
    title: string
    message: string
    type: string
    relatedId: string | null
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
    this.emitToUser(notification.userId, 'notification', payload)
  }

  emitNotificationRead(notificationId: string, userId: number) {
    const payload: WSEventPayload = {
      type: 'notification.read',
      data: { notificationId },
      timestamp: new Date().toISOString(),
      userId,
    }
    this.emitToUser(userId, 'notification', payload)
  }

  emitAllNotificationsRead(userId: number) {
    const payload: WSEventPayload = {
      type: 'notification.read_all',
      data: {},
      timestamp: new Date().toISOString(),
      userId,
    }

    this.emitToUser(userId, 'notification', payload)
  }

  emitNotificationDismissed(notificationId: string, userId: number) {
    const payload: WSEventPayload = {
      type: 'notification.dismissed',
      data: { notificationId },
      timestamp: new Date().toISOString(),
      userId,
    }
    this.emitToUser(userId, 'notification', payload)
  }

  getConnectedUsersCount(): number {
    return this.userSockets.size
  }

  getUserSocketCount(userId: number): number {
    return this.userSockets.get(userId)?.size ?? 0
  }
}

export const ws = new WebSocketService()
