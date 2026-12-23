import { createServer } from 'http'
import cors from 'cors'
import express from 'express'
import { prisma, connectRedis } from '@utils'
import helmet from 'helmet'
import routes from '@routes'
import { ws } from '@/services/websocket'
import { startSapStatusPoller } from '@/services/sap-poller'
import { defaultLimiter } from './utils/limiter'

const app = express()
app.set('trust proxy', 2)
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
    crossOriginEmbedderPolicy: false,
  }),
)

app.use(defaultLimiter)

const port = Number(process.env.PORT ?? 3001)

app.use(
  cors({
    origin: (origin, callback) => {
      // Izinkan server-to-server, Postman, dan curl
      if (!origin) {
        return callback(null, true)
      }

      try {
        const { hostname, protocol } = new URL(origin)

        const isCentralBali =
          protocol === 'https:' &&
          (
            hostname === 'centralbali.com' ||
            hostname.endsWith('.centralbali.com')
          )

        const isLocalhost =
          process.env.NODE_ENV !== 'production' &&
          ['localhost', '127.0.0.1'].includes(hostname)

        return callback(null, isCentralBali || isLocalhost)
      } catch {
        return callback(null, false)
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
)
app.use(express.json())

app.use('/api/v1', routes)

const httpServer = createServer(app)

ws.initialize(httpServer)

httpServer.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`)
  console.log(`WebSocket server ready`)
  void connectRedis()
})

// Reading a page already reconciles with SAP. This is the other half: telling
// somebody when a delivery completes, without waiting for them to look.
startSapStatusPoller()

process.on('beforeExit', async () => {
  await prisma.$disconnect()
})
