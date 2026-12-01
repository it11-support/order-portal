import { NotFound } from '@components'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@contexts'

const NotFoundPage = () => {
  const navigate = useNavigate()
  const { isAdmin, isSalesAdmin } = useAuth()

  const handleBack = () => {
    navigate(isAdmin || isSalesAdmin ? '/dashboard' : '/', {
      replace: true,
    })
  }

  return <NotFound onBack={handleBack} />
}

export default NotFoundPage
