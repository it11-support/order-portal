import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'

import './styles/index.css'
import { router } from './app/routes/router'
import AuthProvider, {
  CartProvider,
  OrderProvider,
  CategoriesProvider,
  ProductsProvider,
  NotificationsProvider,
  WebSocketProvider,
  AccessDeniedProvider,
} from '@contexts'
import { Toaster } from '@/app/components/ui/sonner'
import AccessDeniedBoundary from '@/app/components/AccessDeniedBoundary'

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <AccessDeniedProvider>
      <AccessDeniedBoundary>
        <WebSocketProvider>
          <CategoriesProvider>
            <ProductsProvider>
              <OrderProvider>
                <CartProvider>
                  <NotificationsProvider>
                    <RouterProvider router={router} />
                  </NotificationsProvider>
                  <Toaster
                    closeButton
                    toastOptions={{
                      classNames: {
                        closeButton: '!left-auto !right-0 !translate-x-1/3',
                      },
                    }}
                  />
                </CartProvider>
              </OrderProvider>
            </ProductsProvider>
          </CategoriesProvider>
        </WebSocketProvider>
      </AccessDeniedBoundary>
    </AccessDeniedProvider>
  </AuthProvider>,
)
