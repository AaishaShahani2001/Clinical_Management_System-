# Clinical Management System — Backend

Node.js / Express REST API for the Clinical Management System.

## Stack

- Node.js (ES Modules)
- Express.js
- MySQL
- Prisma ORM 7 with the MariaDB driver adapter
- JWT authentication
- bcrypt password hashing

## Setup

```bash
cd backend
npm install
copy .env.example .env
```

Update `.env` with the local MySQL connection string, `JWT_SECRET`, and the `SEED_*` values. Do not commit `.env`.

```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

The seed loads roles, permissions, demo users, and patient `PAT-2026-0001` linked to `patient@gmail.com`.

Current local seed accounts:

| Role | Email | Password |
| --- | --- | --- |
| Clinic Administrator | `admin@fuchsius.com` | `Admin@12345` |
| Receptionist | `receptionist@fuchsius.com` | `Demo@12345` |
| Billing Staff | `billing@fuchsius.com` | `Demo@12345` |
| Doctor | `doctor@gmail.com` | `Demo@12345` |
| Patient | `patient@gmail.com` | `Demo@12345` |
| Visitor | `visitor@fuchsius.com` | `Demo@12345` |

The Visitor account is `PENDING` and cannot sign in.

## Start

```bash
npm run dev
```

The API listens on `http://localhost:5000`. Health check: `GET /api/v1/health`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the server with file watching |
| `npm start` | Start the server |
| `npm run prisma:generate` | Generate the Prisma 7 client |
| `npm run prisma:seed` | Seed roles, permissions, demo users, and the linked patient |
| `npm test` | Run Node.js tests |

## API

Prefix: `/api/v1`.

| Method | Path | Access |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/auth/signup` | Public |
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Signed in |
| POST | `/auth/logout` | Signed in |
| GET, POST | `/users` | Admin |
| GET, PUT, DELETE | `/users/:id` | Admin |
| PATCH | `/users/:id/role` | Admin |
| PATCH | `/users/:id/status` | Admin |
| GET, POST | `/roles` | Admin |
| GET, PUT, DELETE | `/roles/:id` | Admin |
| PUT | `/roles/:id/permissions` | Admin |
| GET | `/permissions` | Admin |
| GET, POST | `/patients` | Staff; patients cannot list all records |
| GET | `/patients/:id` | Admin, doctor, receptionist, or the linked patient |
| PUT | `/patients/:id` | Admin, receptionist |
| PATCH | `/patients/:id/status` | Admin, receptionist |
| GET | `/audit-history` | Admin |
| GET | `/audit-logs` | Admin |

Signup rules:

- The submitted role is ignored.
- A new email with no patient record creates a **Visitor** with **Pending** status.
- An email that matches one unlinked patient creates an active **Patient** account and links it to that record.
- Registering a patient later with a Visitor or unlinked Patient email links that account and sets the Patient role.
- Receptionist registration does not create a user account.
- Login rejects Visitor, pending, inactive, and suspended accounts.

## Structure

```text
backend/
├── prisma/                 schema, migrations, seed.js
├── src/
│   ├── config/
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── routes/
│   ├── middleware/
│   ├── validators/
│   ├── utils/
│   ├── constants/
│   ├── app.js
│   └── server.js
├── prisma7.config.ts
├── .env.example
└── package.json
```

Request flow: routes → middleware → controllers → services → repositories → Prisma / MySQL.
