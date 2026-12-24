import { Monitor, Smartphone } from 'lucide-react'
import { Button } from '@/app/components/ui/button'

type Props = {
  profile: ProfileData
}

import { getDeviceName, formatSessionDate } from './session-utils'
import { ProfileData } from './AccountInfo'

const ActiveSessions = ({ profile }: Props) => {
  const {
    sessions,
    sessionsLoading: isLoading,
    sessionsError: error,
    refreshSessions: mutate,
    busy,
    revokeSession,
    logoutAll,
  } = profile

  return (
    <section className="bg-white border border-border rounded-xl p-4">
      <h2 className="text-sm font-semibold mb-4">Perangkat Aktif</h2>

      {isLoading && <p className="text-sm text-muted-foreground">Memuat sesi...</p>}

      {error && (
        <button type="button" onClick={() => void mutate()} className="text-sm text-destructive">
          Gagal memuat sesi. Coba lagi.
        </button>
      )}

      {!isLoading && !error && sessions.length === 0 && (
        <p className="text-sm text-muted-foreground">Tidak ada sesi aktif.</p>
      )}

      <div className="divide-y divide-border">
        {sessions.map((session) => {
          const isMobile = /Android|iPhone|iPad|Mobile/i.test(session.userAgent ?? '')

          const Icon = isMobile ? Smartphone : Monitor

          return (
            <div key={session.id} className="flex items-start gap-3 py-3">
              <Icon size={20} className="shrink-0 text-muted-foreground mt-1" />

              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-sm font-semibold">{getDeviceName(session.userAgent)}</p>

                {session.isCurrent && (
                  <span className="text-xs text-emerald-600">Perangkat ini</span>
                )}

                <p className="text-xs text-muted-foreground">
                  {formatSessionDate(session.createdAt)}
                </p>

                {session.ipAddress && (
                  <p className="text-xs text-muted-foreground">IP: {session.ipAddress}</p>
                )}
              </div>

              {!session.isCurrent && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy !== null}
                  onClick={() => void revokeSession(session.id)}
                >
                  {busy === session.id ? 'Memproses...' : 'Cabut'}
                </Button>
              )}
            </div>
          )
        })}
      </div>

      {sessions.length > 0 && (
        <div className="pt-2 mt-2 flex justify-center">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs text-destructive"
            disabled={busy !== null}
            onClick={() => void logoutAll()}
          >
            Keluar dari semua perangkat
          </Button>
        </div>
      )}
    </section>
  )
}

export default ActiveSessions
