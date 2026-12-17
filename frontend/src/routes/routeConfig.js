import HomePage from '../pages/common/HomePage.jsx'
import LoginPage from '../pages/auth/LoginPage.jsx'
import RegisterPage from '../pages/auth/RegisterPage.jsx'
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage.jsx'
import ResetPasswordPage from '../pages/auth/ResetPasswordPage.jsx'

// Public pages (no login needed). Protected pages are declared in AppRoutes.jsx.
const routeConfig = [
  { path: '/', element: HomePage },
  { path: '/login', element: LoginPage },
  { path: '/register', element: RegisterPage },
  { path: '/forgot-password', element: ForgotPasswordPage },
  { path: '/reset-password', element: ResetPasswordPage },
]

export default routeConfig
