import HomePage from '../pages/common/HomePage.jsx'
import SignInPage from '../pages/common/SignInPage.jsx'
import SignUpPage from '../pages/common/SignUpPage.jsx'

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
]

export default routeConfig
