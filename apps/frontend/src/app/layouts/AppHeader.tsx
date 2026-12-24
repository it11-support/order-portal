import { ArrowLeft, LogOut, Package, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@contexts'
import NotificationPanel from '@/app/components/notifications/NotificationPanel'

type AppHeaderProps = {
  title: React.ReactNode
  showBack?: boolean
  backTo?: string | number
}

const AppHeader = ({ title, showBack = false, backTo }: AppHeaderProps) => {
  const navigate = useNavigate()
  const { logout } = useAuth()

  const goBack = () => {
    if (typeof backTo === 'number') {
      navigate(backTo)
    } else if (backTo) {
      navigate(backTo)
    } else {
      navigate('/')
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-border flex items-center gap-3 px-4 h-16 lg:h-16">
      {showBack && (
        <button
          onClick={goBack}
          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-secondary transition-colors shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
      )}
      {!showBack && (
        <div className="lg:hidden w-9 h-9 flex items-center justify-center rounded-xl bg-primary shrink-0">
          <Package size={17} className="text-white" />
        </div>
      )}
      <h1 className="flex-1 text-[15px] font-bold text-foreground truncate">{title}</h1>
      <NotificationPanel />
      <button
        type="button"
        onClick={() => navigate('/profile')}
        aria-label="Profil saya"
        title="Profil saya"
        className="lg:hidden w-9 h-9 flex items-center justify-center rounded-full hover:bg-secondary transition-colors text-muted-foreground"
      >
        <UserRound size={19} />
      </button>
      <button
        onClick={logout}
        className="lg:hidden w-9 h-9 flex items-center justify-center rounded-full hover:bg-secondary transition-colors text-muted-foreground"
      >
        <LogOut size={17} />
      </button>
    </header>
  )
}
export default AppHeader
