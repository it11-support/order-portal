import { NotFound } from '@components'
import { useNavigate } from 'react-router-dom'

const NotFoundPage = () => {
  const navigate = useNavigate()

  const handleBack = () => {
    navigate('/', {
      replace: true,
    })
  }

  return <NotFound onBack={handleBack} />
}

export default NotFoundPage
