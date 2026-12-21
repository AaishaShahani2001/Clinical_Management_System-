# Clinical Management System — Frontend

React frontend for the Fuchsius clinical suite. Sign-in, signup, user management, role management, patient records, and audit screens call the API at `http://localhost:5000/api/v1`.

## Stack

- React 19 and Vite
- React Router 7
- Tailwind CSS 4
- Axios

## Run

Start the backend first. See `../backend/README.md`.

```bash
npm install
copy .env.example .env
npm run dev
```

The dev server is usually at `http://localhost:5173`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

`VITE_API_BASE_URL` defaults to `http://localhost:5000/api/v1`. Sign-in does not fall back to mock accounts when the API is offline.

## Sign in

Shared sign-in is `/login`. Admin sign-in is `/admin/login`. The account role from the API decides which portal opens.

These accounts are for local development only.

| Role | Email | Password | Portal |
| --- | --- | --- | --- |
| Clinic Administrator | `admin@fuchsius.com` | `Admin@12345` | `/admin` |
| Receptionist | `receptionist@fuchsius.com` | `Demo@12345` | `/receptionist` |
| Billing Staff | `billing@fuchsius.com` | `Demo@12345` | `/billing-staff` |
| Doctor | `doctor@gmail.com` | `Demo@12345` | `/doctor` |
| Patient | `patient@gmail.com` | `Demo@12345` | `/patient` |

`visitor@fuchsius.com` / `Demo@12345` is seeded as a pending Visitor and cannot sign in until an administrator assigns a role.

## Signup and patients

Signup at `/signup` creates the user in the database immediately.

- A matching unlinked patient email creates a **Patient** account and links it to that record.
- Any other new email creates a **Visitor** account with **Pending** status. It appears in Admin User Management.
- If a Visitor later matches a newly registered patient email, that account becomes **Patient**.

Receptionist patient registration is saved through `POST /api/v1/patients`. It does not create a login by itself.

## Portals

Public pages: Home, About, Contact, Sign in, Sign up, Forgot password, and Reset password.

**Admin** (`/admin`) — dashboard, users, roles, patients, audit history, audit logs, staff, and reports. Appointment, medical record, billing, and settings items in the sidebar are still placeholders.

**Receptionist** (`/receptionist`) — front desk and API-backed patient list, profile, and four-step registration. Appointment and billing pages still use browser demo data.

**Billing Staff** (`/billing-staff`) — billing screens that still use browser demo data.

**Doctor** (`/doctor`) — clinical screens that still use browser demo data.

**Patient** (`/patient`) — dashboard, profile, medical record, consultations, and prescriptions. After sign-in, the profile is loaded from the linked patient record.

## Folders

```text
src/
  components/             shared UI
  features/authentication JWT session and API sign-in
  features/user-management
  layouts/
  pages/
  routes/
  services/               Axios API clients
  styles/
  utils/
```
