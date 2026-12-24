import { prisma } from '@/utils'
import {
  reconcileRequests,
  type DeliveryCoverage,
} from '@/services/sap-sync'

/**
 * Keeps portal order statuses synchronized with SAP.
 *
 * Only orders with active statuses are reconciled.
 * Status changes are published without requiring customers
 * to open their order details.
 */

const LIVE_STATUSES = ['pending', 'confirmed', 'processing']

const BATCH_SIZE = 500

export interface PollResult {
  scanned: number
  changed: number
}

export const pollSapOrderStatuses = async (): Promise<PollResult> => {
  let scanned = 0
  let changed = 0
  let cursor: string | undefined

  for (;;) {
    const requests = await prisma.portalRequest.findMany({
      where: {
        status: { in: LIVE_STATUSES },
      },
      select: {
        id: true,
        status: true,
        customerId: true,
        sapCompanyId: true,
        sapDocEntry: true,
        sapSyncedAt: true,
        customer: {
          select: {
            CardCode: true,
            CardName: true,
            CntctPrsn: true,
            SlpCode: true,
          },
        },
      },
      orderBy: { id: 'asc' },
      take: BATCH_SIZE,
      ...(cursor
        ? { cursor: { id: cursor }, skip: 1 }
        : {}),
    })

    if (!requests.length) break

    scanned += requests.length

    const before = new Map(
      requests.map((row) => [row.id, row.status]),
    )

    const views = await reconcileRequests(requests)

    for (const [id, status] of views) {
      if (
        status.portalStatus !== undefined &&
        before.get(id) !== status.portalStatus
      ) {
        changed += 1
      }
    }

    cursor = requests[requests.length - 1].id

    if (requests.length < BATCH_SIZE) break
  }

  return {
    scanned,
    changed,
  }
}

/**
 * Starts the SAP order status watcher.
 *
 * Prevents overlapping polling runs and does not keep
 * the process alive when the application shuts down.
 */
export const startSapStatusPoller = (
  intervalMinutes = Number(
    process.env.SAP_POLL_INTERVAL_MINUTES ?? 10,
  ),
) => {
  const minutes =
    Number.isFinite(intervalMinutes) && intervalMinutes > 0
      ? intervalMinutes
      : 10

  const periodMs = minutes * 60_000

  let running = false

  const tick = async () => {
    if (running) return

    running = true

    try {
      const result = await pollSapOrderStatuses()

      if (result.changed) {
        console.log(
          `[sap-poll] ${result.changed} dari ${result.scanned} pesanan berubah status mengikuti sistem`,
        )
      }
    } catch (error) {
      console.error(
        '[sap-poll] gagal memantau status sistem:',
        error,
      )
    } finally {
      running = false
    }
  }

  const timer = setInterval(() => void tick(), periodMs)

  timer.unref?.()

  void tick()

  console.log(
    `Pemantau status sistem aktif setiap ${minutes} menit`,
  )

  return {
    stop: () => clearInterval(timer),
    tick,
  }
}

export type { DeliveryCoverage }