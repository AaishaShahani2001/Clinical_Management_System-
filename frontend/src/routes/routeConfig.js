import HomePage from '../pages/common/HomePage.jsx'
import SignInPage from '../pages/common/SignInPage.jsx'
import SignUpPage from '../pages/common/SignUpPage.jsx'
import AdminLoginPage from '../pages/admin/AdminLoginPage.jsx'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.jsx'
import AdminSectionPage from '../pages/admin/AdminSectionPage.jsx'
import { flattenAdminNavigation } from '../layouts/admin/navigation.js'

const adminSectionRoutes = flattenAdminNavigation()
  .filter((item) => item.to !== '/admin')
  .map((item) => ({
    path: item.to,
    element: AdminSectionPage,
  }))

const routeConfig = [
  {
    path: '/',
    element: HomePage,
  },
  {
    path: '/login',
    element: SignInPage,
  },
  {
    path: '/signup',
    element: SignUpPage,
  },
  {
    path: '/admin/login',
    element: AdminLoginPage,
  },
  {
    path: '/admin',
    element: AdminDashboardPage,
  },
  ...adminSectionRoutes,
]

export default routeConfig
