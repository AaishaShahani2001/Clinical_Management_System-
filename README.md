# Clinical Management System

Fuchsius clinical suite with a React frontend and an Express / Prisma / MySQL API. Sign-in, user management, role management, patient registration, and audit screens use the API. Some clinic screens still use browser demo data.

## Stack

- Frontend: React 19, Vite, React Router 7, Tailwind CSS 4, Axios
- Backend: Node.js, Express, Prisma 7, MySQL, JWT

## Run locally

Start MySQL, then the API, then the frontend.

### Backend

```bash
cd backend
npm install
copy .env.example .env
```

Set `DATABASE_URL`, `JWT_SECRET`, and the `SEED_*` values in `backend/.env`. Do not commit `.env`.

```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
npm run dev
```

The API listens on `http://localhost:5000`. Health check: `GET http://localhost:5000/api/v1/health`.

### Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

The app is usually at `http://localhost:5173`. `VITE_API_BASE_URL` should be `http://localhost:5000/api/v1`. Sign-in requires the API.

## Demo accounts

These accounts are for local development only. They come from the seed file and the current `SEED_*` values.

| Role | Name | Email | Password | Portal |
| --- | --- | --- | --- | --- |
| Clinic Administrator | Dr. Sarah Jenkins | `admin@fuchsius.com` | `Admin@12345` | `/admin` |
| Receptionist | Nadeesha Perera | `receptionist@fuchsius.com` | `Demo@12345` | `/receptionist` |
| Billing Staff | Kavindi Jayawardena | `billing@fuchsius.com` | `Demo@12345` | `/billing-staff` |
| Doctor | Dr. Kamal Silva | `doctor@gmail.com` | `Demo@12345` | `/doctor` |
| Patient | Amaya Fernando | `patient@gmail.com` | `Demo@12345` | `/patient` |
| Visitor | Demo Visitor | `visitor@fuchsius.com` | `Demo@12345` | Cannot sign in until an admin assigns a role |

Shared sign-in is `/login`. Admin sign-in is `/admin/login`. Visitor, pending, inactive, and suspended accounts cannot open a portal.

## Patient registration and signup

Receptionist registration saves the patient in MySQL and does not create a login.

Signup checks the email:

- If that email belongs to one unlinked patient, the account is created as **Patient**, linked to that record, and can sign in to `/patient`.
- If a person signs up first and the receptionist later registers a patient with the same email, the existing Visitor account becomes **Patient** and is linked to the new record.
- If the email is not on a patient record, the account is stored as **Visitor** with **Pending** status and appears in Admin User Management. An administrator assigns the role before that person can sign in.

Email verification is not required for this flow.

## Portals

Public pages: Home, About, Contact, Sign in, Sign up, Forgot password, and Reset password.

**Admin** (`/admin`)

- Dashboard
- User Management and Role Management
- Patient Management from the API
- Audit History and Audit Logs from the API
- Doctor and staff screens
- Reports

Appointment Management, Medical Records, Billing and Payments, and Clinic Settings are still placeholders in the admin sidebar.

**Receptionist** (`/receptionist`)

- Front desk
- Patient list, profile, and the four-step Register / Edit Patient form, saved through the API
- Appointments and billing screens still use browser demo data

**Billing Staff** (`/billing-staff`) — overview, history, payments, counter, and invoices. These screens still use browser demo data.

**Doctor** (`/doctor`) — dashboard, appointments, consultations, medical records, and prescriptions. These screens still use browser demo data.

**Patient** (`/patient`) — dashboard, profile, medical record, consultations, and prescriptions. The linked patient record is loaded from the API after sign-in.

## API

All routes are under `/api/v1`.

| Area | Routes |
| --- | --- |
| Health | `GET /health` |
| Auth | `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` |
| Users | `GET/POST /users`, `GET/PUT/DELETE /users/:id`, `PATCH /users/:id/role`, `PATCH /users/:id/status` |
| Roles | `GET/POST /roles`, `GET/PUT/DELETE /roles/:id`, `PUT /roles/:id/permissions` |
| Permissions | `GET /permissions` |
| Patients | `GET/POST /patients`, `GET/PUT /patients/:id`, `PATCH /patients/:id/status` |
| Audit | `GET /audit-history`, `GET /audit-logs` |

Success responses use `{ success, message, data }`. Errors use `{ success: false, message, errors }`.

## Folders

```text
frontend/     React app
backend/      Express API, Prisma schema, migrations, and seed
```

More detail is in `frontend/README.md` and `backend/README.md`.
