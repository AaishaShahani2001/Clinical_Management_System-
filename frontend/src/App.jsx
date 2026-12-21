import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './features/authentication/AuthProvider.jsx'
import AppRoutes from './routes/AppRoutes.jsx'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
