import { getDeviceName, formatSessionDate } from './session-utils'
import { ProfileData } from './AccountInfo'

type Props = {
  profile: ProfileData
}

const STATUS_LABEL = {
  active: 'Aktif',
  expired: 'Kedaluwarsa',
  revoked: 'Dicabut',
}

const LoginHistory = ({ profile }: Props) => {
  const {
    history: sessions,
    historyLoading: isLoading,
    historyError: error,
    refreshHistory: mutate,
  } = profile

  return (
    <section className="bg-white border border-border rounded-xl p-4">
      <details>
        <summary className="text-sm font-semibold cursor-pointer">Riwayat Login</summary>

        <div className="mt-4">
          {isLoading && <p className="text-sm text-muted-foreground">Memuat riwayat...</p>}

          {error && (
            <button
              type="button"
              onClick={() => void mutate()}
              className="text-sm text-destructive"
            >
              Gagal memuat riwayat. Coba lagi.
            </button>
          )}

          {!isLoading && !error && sessions.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada riwayat login.</p>
          )}

          <div className="divide-y divide-border">
            {sessions.map((session) => (
              <div key={session.id} className="flex items-start justify-between gap-3 py-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium">{getDeviceName(session.userAgent)}</p>

                  <p className="text-xs text-muted-foreground">
                    {formatSessionDate(session.createdAt)}
                  </p>

                  {session.ipAddress && (
                    <p className="text-xs text-muted-foreground">IP: {session.ipAddress}</p>
                  )}
                </div>

                <span
                  className={`text-xs ${
                    session.status === 'active' ? 'text-emerald-600' : 'text-muted-foreground'
                  }`}
                >
                  {STATUS_LABEL[session.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </details>
    </section>
  )
}

export default LoginHistory
