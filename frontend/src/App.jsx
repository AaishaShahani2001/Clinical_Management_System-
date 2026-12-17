import { BrowserRouter } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import AppRoutes from './routes/AppRoutes.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ClinicProvider } from './context/ClinicContext.jsx'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ClinicProvider>
          <AppRoutes />
          <ToastContainer position="top-right" autoClose={2800} hideProgressBar />
        </ClinicProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
