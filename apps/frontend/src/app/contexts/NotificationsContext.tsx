import { createContext, useContext, useEffect, useCallback } from 'react'
import { api } from '@lib'
import { swrFetcher } from '@lib'
import { useAuth } from './authHook'
import { useWSEvent, useWebSocket } from './WebSocketContext'
import useSWR from 'swr'

export type Notification = {
  id: string
  userId: number
  title: string
  message: string
  type: string
  relatedId: string | null
  kind: string | null
  read: boolean
  dismissed: boolean
  createdAt: string
}

type NotificationResponse = {
  data: Notification[]
}

type UnreadCountResponse = {
  data: {
    count: number
  }
}

type NotificationsContextType = {
  notifications: Notification[]
  unreadCount: number
  loading: boolean
  refresh: () => Promise<void>
  markRead: (id: string) => Promise<void>
  dismiss: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
}

const NotificationsContext = createContext<NotificationsContextType | null>(null)

const NotificationsProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth()
  const identity = user ? `${user.role.name}:${user.id}` : ''
  const key = identity ? `/notifications?viewer=${encodeURIComponent(identity)}` : null
  const { data, isLoading, isValidating, mutate } = useSWR<NotificationResponse>(key, swrFetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  })

  const unreadKey = identity
    ? `/notifications/unread-count?viewer=${encodeURIComponent(identity)}`
    : null

  const { data: unreadData, mutate: mutateUnreadCount } = useSWR<UnreadCountResponse>(
    unreadKey,
    swrFetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    },
  )

  const notifications = data?.data ?? []

  const unreadCount =
    unreadData?.data.count ?? notifications.filter((n) => !n.read && !n.dismissed).length
  const loading = isLoading || isValidating

  useEffect(() => {
    if (!identity) {
      void mutate({ data: [] }, { revalidate: false })
    }
  }, [identity, mutate])

  const refresh = useCallback(async () => {
    if (!identity) return

    await Promise.all([mutate(), mutateUnreadCount()])
  }, [identity, mutate, mutateUnreadCount])

  const { connected } = useWebSocket()

  useEffect(() => {
    if (connected) {
      void refresh()
    }
  }, [connected, refresh])

  useWSEvent('notification.created', () => {
    void refresh()
  })

  useWSEvent('notification.read', () => {
    void refresh()
  })

  useWSEvent('notification.dismissed', () => {
    void refresh()
  })

  useWSEvent('notification.read_all', () => {
    void refresh()
  })

  // Memoized because order detail pages list markRead in a useEffect
  // dependency array. A fresh identity on every render would re-run the
  // clearing effect constantly.
  const markRead = useCallback(
    async (id: string) => {
      try {
        await api.patch(`/notifications/${id}/read`)

        await Promise.all([
          mutate(
            (current) =>
              current
                ? {
                    ...current,
                    data: current.data.map((notification) =>
                      String(notification.id) === String(id)
                        ? { ...notification, read: true }
                        : notification,
                    ),
                  }
                : current,
            { revalidate: false },
          ),

          mutateUnreadCount(),
        ])
      } catch {
        await refresh()
      }
    },
    [mutate, mutateUnreadCount, refresh],
  )

  const dismiss = useCallback(
    async (id: string) => {
      try {
        await api.patch(`/notifications/${id}/dismiss`)

        await Promise.all([
          mutate(
            (current) =>
              current
                ? {
                    ...current,
                    data: current.data.filter(
                      (notification) => String(notification.id) !== String(id),
                    ),
                  }
                : current,
            { revalidate: false },
          ),

          mutateUnreadCount(),
        ])
      } catch (error) {
        await refresh()
        throw error
      }
    },
    [mutate, mutateUnreadCount, refresh],
  )

  const markAllRead = useCallback(async () => {
    try {
      await api.patch('/notifications/read-all')

      await Promise.all([
        mutate(
          (current) =>
            current
              ? {
                  ...current,
                  data: current.data.map((notification) => ({
                    ...notification,
                    read: true,
                  })),
                }
              : current,
          { revalidate: false },
        ),

        mutateUnreadCount(),
      ])
    } catch {
      await refresh()
    }
  }, [mutate, mutateUnreadCount, refresh])

  return (
    <NotificationsContext.Provider
      value={{ notifications, unreadCount, loading, refresh, markRead, dismiss, markAllRead }}
    >
      {children}
    </NotificationsContext.Provider>
  )
}

export const useNotifications = () => {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider')
  return ctx
}

export default NotificationsProvider
