import { Shell } from '@layouts'
import { useAuth } from '@contexts'
import ChangePassword from '@components/profile/ChangePassword'
import ActiveSessions from '../components/profile/ActiveSessions'
import LoginHistory from '../components/profile/LoginHistory'
import { useProfile } from '../components/profile/AccountInfo'

const ProfilePage = () => {
  const { user, isCustomer } = useAuth()
  const profile = useProfile()

  if (!user) return null

  const roleName = {
    admin: 'Administrator',
    sales_admin: 'Sales',
    customer: 'Customer',
  }[user.role.name]

  return (
    <Shell title="Profil Saya" showBack backTo={isCustomer ? '/customer-dashboard' : '/dashboard'}>
      <div className="max-w-xl mx-auto space-y-4">
        <section className="bg-white border border-border rounded-xl p-4">
          <h2 className="text-sm font-semibold mb-4">Informasi Akun</h2>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Nama</dt>
              <dd className="font-medium">{user.name}</dd>
            </div>

            <div>
              <dt className="text-muted-foreground">Username</dt>
              <dd className="font-medium">{user.username}</dd>
            </div>

            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="font-medium">{roleName}</dd>
            </div>

            {user.customer && (
              <div>
                <dt className="text-muted-foreground">Customer Code</dt>
                <dd className="font-medium">{user.customer.CardCode}</dd>
              </div>
            )}

            {user.role.name === 'sales_admin' && (
              <div>
                <dt className="text-muted-foreground">SLP Code</dt>
                <dd className="font-medium">{user.slpCode ?? '-'}</dd>
              </div>
            )}
          </dl>
        </section>

        <ChangePassword />
        <ActiveSessions profile={profile} />
        <LoginHistory profile={profile} />
      </div>
    </Shell>
  )
}

export default ProfilePage
