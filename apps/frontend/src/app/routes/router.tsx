import { createBrowserRouter } from 'react-router-dom'

import { AppLayout } from '@layouts'
import { ProtectedRoute } from '@contexts'
import { lazy } from 'react'

const Login = lazy(() => import('@pages/auth/Login'))
const CatalogPage = lazy(() => import('@pages/CatalogPage'))
const SearchPage = lazy(() => import('@pages/SearchPage'))
const CustomersPage = lazy(() => import('@pages/CustomersPage'))
const DashboardPage = lazy(() => import('@pages/DashboardPage'))
const UsersPage = lazy(() => import('@pages/UsersPage'))
const CustomerDashboardPage = lazy(() => import('@pages/CustomerDashboardPage'))
const InquiriesPage = lazy(() => import('@pages/InquiriesPage'))

const OrdersPage = lazy(() => import('@components/orders/OrdersPage'))
const OrderDetailPage = lazy(() => import('@components/orders/OrderDetailPage'))
const SalesOrderEntryPage = lazy(() => import('@components/orders/SalesOrderEntryPage'))

const AdminOrdersPage = lazy(() => import('@components/admin/AdminOrdersPage'))
const AdminOrderDetailPage = lazy(() => import('@components/admin/AdminOrderDetailPage'))
const AdminCategoriesPage = lazy(() => import('@components/admin/AdminCategoriesPage'))
const AdminProductListPage = lazy(() => import('@components/admin/AdminProductListPage'))

const CartPage = lazy(() => import('@components/cart/CartPage'))
const CategoryPage = lazy(() => import('@components/categories/CategoryPage'))
const NotificationsPage = lazy(() => import('@components/notifications/NotificationsPage'))

const NotFoundPage = lazy(() => import('@pages/NotFoundPage'))
const ProfilePage = lazy(() => import('@pages/ProfilePage'))
const InquiryDetailPage = lazy(() => import('@pages/InquiryDetailPage'))

export const router = createBrowserRouter([
  {
    path: '*',
    element: <NotFoundPage />,
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute allowedRoles={['admin', 'customer', 'sales_admin']}>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        path: 'katalog',
        element: <CatalogPage />,
      },
      {
        index: true,
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'search',
        element: <SearchPage />,
      },
      {
        path: 'category/:categoryId',
        element: <CategoryPage />,
      },
      {
        path: 'cart',
        element: (
          <ProtectedRoute allowedRoles={['customer']}>
            <CartPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'orders',
        element: <OrdersPage />,
      },
      {
        path: 'inquiries',
        element: <InquiriesPage />,
      },
      {
        path: 'inquiries/:inquiryId',
        element: <InquiryDetailPage />,
      },
      {
        path: 'orders/:orderId',
        element: <OrderDetailPage />,
      },
      {
        path: 'inquiries/:orderId',
        element: <OrderDetailPage />,
      },
      {
        path: 'admin/orders',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <AdminOrdersPage />
          </ProtectedRoute>
        ),
      },

      {
        path: 'admin/orders/:orderId',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <AdminOrderDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/inquiries/:orderId',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <AdminOrderDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/sales-order',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <SalesOrderEntryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/customers',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <CustomersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/products',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <AdminProductListPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/categories',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <AdminCategoriesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'users',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'sales_admin']}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'customer-dashboard',
        element: (
          <ProtectedRoute allowedRoles={['customer']}>
            <CustomerDashboardPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'notifications',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'customer', 'sales_admin']}>
            <NotificationsPage />
          </ProtectedRoute>
        ),
      },

      {
        path: 'profile',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'customer', 'sales_admin']}>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
    ],
  },
])
