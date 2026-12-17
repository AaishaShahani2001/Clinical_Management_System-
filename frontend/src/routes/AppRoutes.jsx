import { Navigate, Route, Routes } from 'react-router-dom'
import routeConfig from './routeConfig.js'
import ProtectedRoute from './ProtectedRoute.jsx'
import DoctorLayout from '../layouts/doctor/DoctorLayout.jsx'
import PatientLayout from '../layouts/patient/PatientLayout.jsx'
import PlaceholderPage from '../pages/common/PlaceholderPage.jsx'
import DoctorDashboard from '../pages/doctor/DoctorDashboard.jsx'
import MyAppointments from '../pages/doctor/MyAppointments.jsx'
import AppointmentDetails from '../pages/doctor/AppointmentDetails.jsx'
import ConsultationStatus from '../pages/doctor/ConsultationStatus.jsx'
import ConsultationForm from '../pages/doctor/ConsultationForm.jsx'
import DiagnosisForm from '../pages/doctor/DiagnosisForm.jsx'
import ConsultationHistory from '../pages/doctor/ConsultationHistory.jsx'
import PatientDashboard from '../pages/patient/PatientDashboard.jsx'
import ReceptionistHome from '../pages/receptionist/ReceptionistHome.jsx'

function AppRoutes() {
  return (
    <Routes>
      {routeConfig.map(({ path, element: Element }) => (
        <Route key={path} path={path} element={<Element />} />
      ))}

      <Route element={<ProtectedRoute role="doctor" />}>
        <Route path="/doctor" element={<DoctorLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DoctorDashboard />} />
          <Route path="appointments" element={<MyAppointments />} />
          <Route path="appointments/:id" element={<AppointmentDetails />} />
          <Route path="consultations" element={<ConsultationStatus />} />
          <Route path="consultations/:id" element={<ConsultationForm />} />
          <Route path="consultations/:id/diagnosis" element={<DiagnosisForm />} />
          <Route path="history" element={<ConsultationHistory />} />
          <Route path="medical-records" element={<PlaceholderPage title="Medical Records" />} />
          <Route path="prescriptions" element={<PlaceholderPage title="Prescriptions" />} />
          <Route path="rx-history" element={<PlaceholderPage title="Rx History" />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="patient" />}>
        <Route path="/patient" element={<PatientLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="profile" element={<PlaceholderPage title="My Profile" />} />
          <Route path="medical-record" element={<PlaceholderPage title="Medical Record" />} />
          <Route path="consultations" element={<PlaceholderPage title="Consultations" />} />
          <Route path="prescriptions" element={<PlaceholderPage title="Prescriptions" />} />
          <Route path="book-appointment" element={<PlaceholderPage title="Book Appointment" />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="receptionist" />}>
        <Route path="/receptionist" element={<ReceptionistHome />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
