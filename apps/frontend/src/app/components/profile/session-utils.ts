export interface UserSession {
  id: string
  userAgent: string | null
  ipAddress: string | null
  createdAt: string
  expiresAt: string
  revokedAt: string | null
  status: 'active' | 'expired' | 'revoked'
  isCurrent: boolean
}

export interface SessionsResponse {
  data: UserSession[]
}

export const getDeviceName = (userAgent: string | null) => {
  const ua = userAgent ?? ''

  const browser =
    /Edg(?:e|A|iOS)?\//i.test(ua) ? 'Edge'
      : /OPR\//i.test(ua) ? 'Opera'
        : /Firefox|FxiOS/i.test(ua) ? 'Firefox'
          : /Chrome|CriOS/i.test(ua) ? 'Chrome'
            : /Safari/i.test(ua) ? 'Safari'
              : 'Browser tidak dikenal'

  const os =
    /Android/i.test(ua) ? 'Android'
      : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
        : /Windows/i.test(ua) ? 'Windows'
          : /Macintosh|Mac OS/i.test(ua) ? 'macOS'
            : /Linux/i.test(ua) ? 'Linux'
              : 'OS tidak dikenal'

  return `${browser} · ${os}`
}

export const formatSessionDate = (value: string) =>
  new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))