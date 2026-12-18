/* Doctor, appointment, billing, reports, dashboard and front desk routes — Oshani
   To connect them in AppRoutes.jsx, place {adminClinicRoutes} first inside the /admin
   layout route and {receptionistClinicRoutes} inside the /receptionist layout route. */

import { Route } from 'react-router-dom'
import Dashboard from '../pages/admin/Dashboard/Dashboard.jsx'
import Availability from '../pages/admin/DoctorManagement/Availability.jsx'
import DoctorForm from '../pages/admin/DoctorManagement/DoctorForm.jsx'
import DoctorList from '../pages/admin/DoctorManagement/DoctorList.jsx'
import Specializations from '../pages/admin/DoctorManagement/Specializations.jsx'
import Reports from '../pages/admin/Reports/Reports.jsx'
import AppointmentDetails from '../pages/receptionist/AppointmentManagement/AppointmentDetails.jsx'
import AppointmentList from '../pages/receptionist/AppointmentManagement/AppointmentList.jsx'
import Booking from '../pages/receptionist/AppointmentManagement/Booking.jsx'
import RescheduleCancel from '../pages/receptionist/AppointmentManagement/RescheduleCancel.jsx'
import Schedule from '../pages/receptionist/AppointmentManagement/Schedule.jsx'
import BillingCounter from '../pages/billing-staff/BillingManagement/BillingCounter.jsx'
import BillingHistory from '../pages/billing-staff/BillingManagement/BillingHistory.jsx'
import BillingOverview from '../pages/billing-staff/BillingManagement/BillingOverview.jsx'
import GenerateInvoice from '../pages/billing-staff/BillingManagement/GenerateInvoice.jsx'
import InvoiceDetails from '../pages/billing-staff/BillingManagement/InvoiceDetails.jsx'
import PaymentHistory from '../pages/billing-staff/BillingManagement/PaymentHistory.jsx'
import FrontDeskPage from '../pages/receptionist/FrontDeskPage.jsx'
import RegisterPatient from '../pages/receptionist/RegisterPatient/RegisterPatient.jsx'

const appointmentRoutes = (
  <>
    <Route path="appointments" element={<AppointmentList />} />
    <Route path="appointments/new" element={<Booking />} />
    <Route path="appointments/schedule" element={<Schedule />} />
    <Route path="appointments/:appointmentId" element={<AppointmentDetails />} />
    <Route path="appointments/:appointmentId/reschedule" element={<RescheduleCancel />} />
  </>
)

export const billingRoutes = (
  <>
    <Route path="billing" element={<BillingOverview />} />
    <Route path="billing/new" element={<GenerateInvoice />} />
    <Route path="billing/history" element={<BillingHistory />} />
    <Route path="billing/payments" element={<PaymentHistory />} />
    <Route path="billing/counter" element={<BillingCounter />} />
    <Route path="billing/invoices/:invoiceId" element={<InvoiceDetails />} />
  </>
)

export const adminClinicRoutes = (
  <>
    <Route index element={<Dashboard />} />
    <Route path="reports" element={<Reports />} />
    <Route path="staff" element={<DoctorList />} />
    <Route path="staff/new" element={<DoctorForm />} />
    <Route path="staff/specializations" element={<Specializations />} />
    <Route path="staff/availability" element={<Availability />} />
    <Route path="staff/:doctorId/edit" element={<DoctorForm />} />
    {appointmentRoutes}
    {billingRoutes}
  </>
)

export const receptionistClinicRoutes = (
  <>
    <Route index element={<FrontDeskPage />} />
    <Route path="patients/register" element={<RegisterPatient />} />
    {appointmentRoutes}
    {billingRoutes}
  </>
)
