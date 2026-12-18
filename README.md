# Clinical Management System — Frontend

React frontend for the CuraClinic / Fuchsius clinical suite. Sign-in, role portals, and clinic records run in the browser with mock accounts and demo data. There is no backend required to use the screens below.

## Stack

- React 19 and Vite
- React Router 7
- Tailwind CSS 4
- Axios (used only when a login API is reachable; otherwise sign-in falls back to the mock accounts)

## Run

```bash
npm install
npm run dev
```

The dev server is usually at `http://localhost:5173`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

Copy `.env.example` to `.env` if you point Axios at an API. `VITE_API_BASE_URL` defaults to `http://localhost:5000/api`. Portal sign-in still works when that server is offline.

## Sign in

Shared sign-in is at `/login`. Choose **Patient**, **Billing Staff**, **Receptionist**, or **Doctor**, then use that role’s account. The **Admin** chip opens `/admin/login`.

These accounts are for local development only. They are not production security.

| Role | Name | Email or id | Password | Portal |
| --- | --- | --- | --- | --- |
| Clinic Administrator | Dr. Sarah Jenkins | `admin@fuchsius.com` or `admin` | `Admin@12345` | `/admin` |
| Receptionist | Nadeesha Perera | `receptionist@fuchsius.com` | `Reception@12345` | `/receptionist` |
| Billing Staff | Kavindi Jayawardena | `billing@fuchsius.com` or `BIL-001` | `Billing@12345` | `/billing-staff/billing` |
| Doctor | Dr. Kamal Silva | `doctor@gmail.com` | `doctor@1234` | `/doctor` |
| Doctor | Dr. Nimal Perera | `dr.nimal@fuchsius.com` | `Doctor@12345` | `/doctor` |
| Patient | Amaya Fernando | `patient@gmail.com` | `patient@1234` | `/patient` |
| Patient | Kavindu Silva | `kavindu.silva@example.com` or `P-1042` | `Patient@12345` | `/patient` |

Sources: `src/features/authentication/config/mockCredentials.js` and `src/features/authentication/adminCredentials.js`.

Each portal only opens for its own role. Logout returns to the matching sign-in page.

## What each portal includes

Public pages: Home, About, Contact, Sign in, Forgot password, Reset password, and Sign up.

**Admin** (`/admin`) — Fuchsius admin portal.

- Dashboard with clinic KPI cards, revenue, doctor performance, and recent activity
- User Management and Role Management, including the Billing Staff role
- Doctor & Staff Management (list, add, edit, specializations, availability)
- Patient Management (view only)
- Reports & Analytics
- Audit History and Audit Logs

Appointment Management, Medical Records, Billing & Payments, and Clinic Settings are still placeholders in the admin sidebar.

**Receptionist** (`/receptionist`) — front desk.

- Front Desk
- Patient list, patient profile, and a 4-step Register / Edit Patient form
- Appointments, booking, schedule, details, and reschedule
- Billing pages are also available under `/receptionist/billing`

Patient records added at the front desk stay in this browser (`localStorage`).

**Billing Staff** (`/billing-staff`) — billing portal.

- Overview
- Billing History
- Payments
- Billing Counter
- Generate Invoice and invoice details

**Doctor** (`/doctor`) — dashboard, appointments, consultations, consultation history, medical records, prescriptions, and Rx history.

**Patient** (`/patient`) — dashboard, profile, medical record, consultations, and prescriptions.

Clinic invoices, payments, doctors, and appointments use the demo data in `src/features/other-modules/`. Changes stay in this browser.

## Folders

```text
src/
  assets/                 images
  components/common/      shared form, table, and feedback components
  components/project-specific/
  features/
    authentication/       mock accounts, sessions, admin sign-in
    user-management/      admin user directory
    other-modules/        clinic, billing, and appointment demo data
    clinical/             doctor and patient clinical data
    audit-management/
  hooks/
  layouts/                admin, receptionist, billing-staff, doctor, patient, header, footer
  pages/
    common/               home, about, contact, sign-in
    admin/
    receptionist/         front desk, register patient, appointments
    billing-staff/        billing management
    doctor/
    patient/
  routes/                 AppRoutes and protected routes
  services/               Axios client
  styles/                 Tailwind entry and design tokens
  utils/
```
