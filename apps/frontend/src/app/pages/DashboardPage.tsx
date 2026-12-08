import { Users, UserCheck, UserX, LockIcon } from 'lucide-react'
import { Loader } from '@components'
import { Shell } from '@layouts'
import { useAuth } from '@contexts'
import { swrFetcher } from '@lib'
import useSWR from 'swr'
import InventoryOverview from '../components/inventory/InventoryOverview'

type CustomerStatsResponse = {
  data: {
    total: number
    active: number
    inactive: number
    withLogin: number
  }
}

const DashboardPage = () => {
  const { user: currentUser, isAdmin } = useAuth()

  const {
    data: customerData,
    isLoading,
    error,
  } = useSWR<CustomerStatsResponse>('/customers/stats', swrFetcher, {
    revalidateOnFocus: false,
  })

  const { total = 0, active = 0, inactive = 0, withLogin = 0 } = customerData?.data ?? {}

  const stats = [
    {
      label: 'Total Customer',
      value: total,
      icon: Users,
    },
    {
      label: 'Customer Dengan Login Aktif',
      value: withLogin,
      icon: LockIcon,
    },
    {
      label: 'Aktif',
      value: active,
      icon: UserCheck,
    },
    {
      label: 'Non-Aktif',
      value: inactive,
      icon: UserX,
    },
  ]

  return (
    <Shell title="Dashboard" showBack={false}>
      <div className="space-y-6">
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error.message}
          </p>
        )}

        <div className="bg-primary text-white rounded-2xl p-5 lg:p-7 relative overflow-hidden">
          <div className="absolute right-6 top-1/2 -translate-y-1/2 text-7xl opacity-10 select-none pointer-events-none">
            <Users size={64} />
          </div>

          <p className="text-white/60 text-xs font-semibold uppercase tracking-wider">
            Selamat datang
          </p>

          <p className="font-bold text-xl lg:text-2xl mt-0.5">{currentUser?.name ?? '-'}</p>

          <p className="text-white/60 text-sm mt-1">
            {isAdmin ? 'Semua pelanggan' : 'Pelanggan di bawah tanggung jawab Anda'}
          </p>
        </div>

        {isLoading ? (
          <Loader label="Memuat dashboard..." className="py-20" />
        ) : (
          <>
            <div className="min-w-0 space-y-4">
              <InventoryOverview />
              <h3 className="text-lg font-bold text-foreground mb-2">Customer</h3>

              <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3">
                {stats.map((s) => (
                  <div
                    key={s.label}
                    className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-white p-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary">
                      <s.icon size={20} className="text-muted-foreground" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-muted-foreground">
                        {s.label}
                      </p>

                      <p className="mt-0.5 text-xl font-bold tabular-nums text-foreground">
                        {s.value}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </Shell>
  )
}

export default DashboardPage
