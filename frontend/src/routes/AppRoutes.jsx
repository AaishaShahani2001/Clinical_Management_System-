import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import HomePage from '../pages/common/HomePage.jsx'
import ContactUs from '../pages/common/ContactUs.jsx'
import AboutUs from '../pages/common/AboutUs.jsx'
import SignInPage from '../pages/common/SignInPage.jsx'
import ForgotPasswordPage from '../pages/common/ForgotPasswordPage.jsx'
import ResetPasswordPage from '../pages/common/ResetPasswordPage.jsx'
import SignUpPage from '../pages/common/SignUpPage.jsx'
import VerifyEmailPage from '../pages/common/VerifyEmailPage.jsx'
import AdminLoginPage from '../pages/admin/AdminLoginPage.jsx'
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.jsx'
import AdminSectionPage from '../pages/admin/AdminSectionPage.jsx'
import UserManagementPage, { UserManagementLayout } from '../pages/admin/UserManagement/UserManagement.jsx'
import UserForm from '../pages/admin/UserManagement/UserForm.jsx'
import UserDetails from '../pages/admin/UserManagement/UserDetails.jsx'
import RoleManagementPage, { RoleManagementLayout } from '../pages/admin/RoleManagement/RoleManagement.jsx'
import RoleForm from '../pages/admin/RoleManagement/RoleForm.jsx'
import RoleDetails from '../pages/admin/RoleManagement/RoleDetails.jsx'
import RoleAssignedStaff from '../pages/admin/RoleManagement/RoleAssignedStaff.jsx'
import PatientList from '../pages/admin/PatientManagement/PatientList.jsx'
import PatientProfile from '../pages/admin/PatientManagement/PatientProfile.jsx'
import DoctorList from '../pages/admin/DoctorManagement/DoctorList.jsx'
import DoctorForm from '../pages/admin/DoctorManagement/DoctorForm.jsx'
import Specializations from '../pages/admin/DoctorManagement/Specializations.jsx'
import Availability from '../pages/admin/DoctorManagement/Availability.jsx'
import Reports from '../pages/admin/Reports/Reports.jsx'
import RegisterPatient from '../pages/receptionist/RegisterPatient/RegisterPatient.jsx'
import AuditHistory from '../pages/admin/AuditManagement/AuditHistory.jsx'
import AuditLogs from '../pages/admin/AuditManagement/AuditLogs.jsx'
import MainLayout from '../layouts/admin/MainLayout.jsx'
import DoctorMainLayout from '../layouts/doctor/MainLayout.jsx'
import PatientMainLayout from '../layouts/patient/MainLayout.jsx'
import ReceptionistMainLayout from '../layouts/receptionist/MainLayout.jsx'
import BillingStaffMainLayout from '../layouts/billing-staff/MainLayout.jsx'
import DoctorDashboardPage from '../pages/doctor/DoctorDashboardPage.jsx'
import DoctorAppointmentsPage from '../pages/doctor/DoctorAppointmentsPage.jsx'
import DoctorAppointmentDetailsPage from '../pages/doctor/DoctorAppointmentDetailsPage.jsx'
import DoctorConsultationStatusPage from '../pages/doctor/DoctorConsultationStatusPage.jsx'
import DoctorConsultationFormPage from '../pages/doctor/DoctorConsultationFormPage.jsx'
import DoctorConsultationHistoryPage from '../pages/doctor/DoctorConsultationHistoryPage.jsx'
import DoctorMedicalRecordsPage from '../pages/doctor/DoctorMedicalRecordsPage.jsx'
import DoctorPrescriptionsPage from '../pages/doctor/DoctorPrescriptionsPage.jsx'
import DoctorRxHistoryPage from '../pages/doctor/DoctorRxHistoryPage.jsx'
import PatientDashboardPage from '../pages/patient/PatientDashboardPage.jsx'
import PatientProfilePage from '../pages/patient/PatientProfilePage.jsx'
import PatientMedicalRecordPage from '../pages/patient/PatientMedicalRecordPage.jsx'
import PatientConsultationsPage from '../pages/patient/PatientConsultationsPage.jsx'
import PatientPrescriptionsPage from '../pages/patient/PatientPrescriptionsPage.jsx'
import { flattenAdminNavigation } from '../layouts/admin/navigation.js'
import { getAdminReturnPath } from '../features/authentication/adminSession.js'
import useAuth from '../hooks/useAuth.js'
import { ROLES, hasRole } from '../utils/roles.js'
import ProtectedRoute from './ProtectedRoute.jsx'
import { billingRoutes, receptionistClinicRoutes } from './clinicRoutes.jsx'

const adminSections = flattenAdminNavigation().filter(
  (item) => item.to !== '/admin' && item.to !== '/admin/users' && item.to !== '/admin/roles' && item.to !== '/admin/patients' && item.to !== '/admin/staff' && item.to !== '/admin/reports' && item.to !== '/admin/audit' && item.to !== '/admin/audit/logs',
)

function toAdminChildPath(path) {
  return path.startsWith('/admin/') ? path.slice('/admin/'.length) : path
}

function RouteFallback({ title, message, standalone = false }) {
  const content = (
    <section className="rounded-[12px] border border-divider bg-white p-6">
      <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
        Clinical management platform
      </p>
      <h1 className="mt-2 text-main-heading font-semibold text-body-text">{title}</h1>
      <p className="mt-2 max-w-2xl text-body leading-6 text-muted">{message}</p>
    </section>
  )

  if (!standalone) return content

  return (
    <main className="flex min-h-svh items-center justify-center bg-app-background px-6">
      {content}
    </main>
  )
}

function AdminLoginRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return null
  }
  const location = useLocation()

  if (user && hasRole(user, [ROLES.CLINIC_ADMINISTRATOR])) {
    return <Navigate to={getAdminReturnPath(location.state)} replace />
  }

  return <AdminLoginPage />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/contact" element={<ContactUs />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/login" element={<SignInPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/admin/login" element={<AdminLoginRoute />} />

      <Route
        element={
          <ProtectedRoute
            allowedRoles={[ROLES.CLINIC_ADMINISTRATOR]}
            loginPath="/admin/login"
          />
        }
      >
        <Route path="/admin" element={<MainLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<UserManagementLayout />}>
            <Route index element={<UserManagementPage />} />
            <Route path="new" element={<UserForm />} />
            <Route path=":userId/edit" element={<UserForm />} />
            <Route path=":userId" element={<UserDetails />} />
          </Route>
          <Route path="audit/logs" element={<AuditLogs />} />
          <Route path="audit" element={<AuditHistory />} />
          <Route path="patients" element={<PatientList />} />
          <Route path="patients/:patientId" element={<PatientProfile />} />
          <Route path="staff" element={<DoctorList />} />
          <Route path="staff/new" element={<DoctorForm />} />
          <Route path="staff/specializations" element={<Specializations />} />
          <Route path="staff/availability" element={<Availability />} />
          <Route path="staff/:doctorId/edit" element={<DoctorForm />} />
          <Route path="reports" element={<Reports />} />
          <Route path="roles" element={<RoleManagementLayout />}>
            <Route index element={<RoleManagementPage />} />
            <Route path="new" element={<RoleForm />} />
            <Route path=":roleId/edit" element={<RoleForm />} />
            <Route path=":roleId/staff" element={<RoleAssignedStaff />} />
            <Route path=":roleId" element={<RoleDetails />} />
          </Route>
          {adminSections.map((item) => (
            <Route
              key={item.to}
              path={toAdminChildPath(item.to)}
              element={<AdminSectionPage />}
            />
          ))}
          <Route
            path="*"
            element={
              <RouteFallback
                title="Page not found"
                message="This page is not available yet."
              />
            }
          />
        </Route>
      </Route>

      <Route
        element={<ProtectedRoute allowedRoles={[ROLES.DOCTOR]} loginPath="/login" />}
      >
        <Route path="/doctor" element={<DoctorMainLayout />}>
          <Route index element={<DoctorDashboardPage />} />
          <Route path="appointments" element={<DoctorAppointmentsPage />} />
          <Route path="appointments/:appointmentId" element={<DoctorAppointmentDetailsPage />} />
          <Route path="consultations" element={<DoctorConsultationStatusPage />} />
          <Route path="consultations/new" element={<DoctorConsultationFormPage />} />
          <Route path="consultations/:consultationId" element={<DoctorConsultationFormPage />} />
          <Route path="consultation-history" element={<DoctorConsultationHistoryPage />} />
          <Route path="medical-records" element={<DoctorMedicalRecordsPage />} />
          <Route path="medical-records/:patientId" element={<DoctorMedicalRecordsPage />} />
          <Route path="prescriptions" element={<DoctorPrescriptionsPage />} />
          <Route path="prescriptions/:rxId" element={<DoctorPrescriptionsPage />} />
          <Route path="rx-history" element={<DoctorRxHistoryPage />} />
          <Route
            path="*"
            element={
              <RouteFallback
                title="Page not found"
                message="This doctor portal page is not available yet."
              />
            }
          />
        </Route>
      </Route>

      <Route
        element={<ProtectedRoute allowedRoles={[ROLES.RECEPTIONIST]} loginPath="/login" />}
      >
        <Route path="/receptionist" element={<ReceptionistMainLayout />}>
          {receptionistClinicRoutes}
          <Route path="patients" element={<PatientList />} />
          <Route path="patients/:patientId/edit" element={<RegisterPatient />} />
          <Route path="patients/:patientId" element={<PatientProfile />} />
        </Route>
      </Route>

      <Route
        element={<ProtectedRoute allowedRoles={[ROLES.BILLING_STAFF]} loginPath="/login" />}
      >
        <Route path="/billing-staff" element={<BillingStaffMainLayout />}>
          <Route index element={<Navigate to="billing" replace />} />
          {billingRoutes}
          <Route
            path="*"
            element={
              <RouteFallback
                title="Page not found"
                message="This billing portal page is not available yet."
              />
            }
          />
        </Route>
      </Route>

      <Route
        element={<ProtectedRoute allowedRoles={[ROLES.PATIENT]} loginPath="/login" />}
      >
        <Route path="/patient" element={<PatientMainLayout />}>
          <Route index element={<PatientDashboardPage />} />
          <Route path="profile" element={<PatientProfilePage />} />
          <Route path="profile/:patientId" element={<PatientProfilePage />} />
          <Route path="medical-record" element={<PatientMedicalRecordPage />} />
          <Route path="medical-record/:patientId" element={<PatientMedicalRecordPage />} />
          <Route path="consultations" element={<PatientConsultationsPage />} />
          <Route path="consultations/:patientId" element={<PatientConsultationsPage />} />
          <Route path="prescriptions" element={<PatientPrescriptionsPage />} />
          <Route path="prescriptions/:patientId" element={<PatientPrescriptionsPage />} />
          <Route
            path="*"
            element={
              <RouteFallback
                title="Page not found"
                message="This patient portal page is not available yet."
              />
            }
          />
        </Route>
      </Route>

      <Route
        path="*"
        element={
          <RouteFallback
            standalone
            title="Page not found"
            message="This page is not available yet."
          />
        }
      />
    </Routes>
  )
}

export default AppRoutes
