/* Doctor, appointment, dashboard and front desk routes — Oshani
   To connect them in AppRoutes.jsx, place {adminClinicRoutes} first inside the /admin
   layout route and {receptionistClinicRoutes} inside the /receptionist layout route. */

import { Route } from 'react-router-dom'
import Dashboard from '../pages/admin/Dashboard/Dashboard.jsx'
import Availability from '../pages/admin/DoctorManagement/Availability.jsx'
import DoctorForm from '../pages/admin/DoctorManagement/DoctorForm.jsx'
import DoctorList from '../pages/admin/DoctorManagement/DoctorList.jsx'
import Specializations from '../pages/admin/DoctorManagement/Specializations.jsx'
import AppointmentDetails from '../pages/common/AppointmentManagement/AppointmentDetails.jsx'
import AppointmentList from '../pages/common/AppointmentManagement/AppointmentList.jsx'
import Booking from '../pages/common/AppointmentManagement/Booking.jsx'
import FrontDeskPage from '../pages/receptionist/FrontDeskPage.jsx'

const appointmentRoutes = (
  <>
    <Route path="appointments" element={<AppointmentList />} />
    <Route path="appointments/new" element={<Booking />} />
    <Route path="appointments/:appointmentId" element={<AppointmentDetails />} />
  </>
)

export const adminClinicRoutes = (
  <>
    <Route index element={<Dashboard />} />
    <Route path="staff" element={<DoctorList />} />
    <Route path="staff/new" element={<DoctorForm />} />
    <Route path="staff/specializations" element={<Specializations />} />
    <Route path="staff/availability" element={<Availability />} />
    <Route path="staff/:doctorId/edit" element={<DoctorForm />} />
    {appointmentRoutes}
  </>
)

export const receptionistClinicRoutes = (
  <>
    <Route index element={<FrontDeskPage />} />
    {appointmentRoutes}
  </>
)
