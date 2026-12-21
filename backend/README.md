# Clinical Management System — Backend

Node.js / Express REST API for the Clinical Management System. This folder is separate from the React frontend.

## Stack

- Node.js (ES Modules)
- Express.js
- JavaScript
- MySQL
- Prisma ORM 7 with the MariaDB driver adapter
- JWT authentication reserved for later work

## Setup

```bash
cd backend
npm install
copy .env.example .env
npx prisma generate
```

Update `.env` with the local MySQL connection string and other placeholders. Do not commit `.env`.

The existing Prisma schema and initial migration are already in `prisma/`.

To load the initial roles, permissions, and local demo users:

```bash
npx prisma db seed
```

Set the `SEED_*` values in `.env` before seeding. Demo passwords are hashed before they are stored.

## Start

```bash
npm run dev
```

The API listens on `http://localhost:5000` by default. A health check is available at `GET /api/v1/health`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the server with file watching |
| `npm start` | Start the server |
| `npm run prisma:generate` | Generate the Prisma 7 client |
| `npm run prisma:seed` | Seed roles, permissions, and demo users |
| `npm test` | Run Node.js tests when they are added |

## Structure

```text
backend/
├── prisma/                 schema, migrations, seed.js
├── src/
│   ├── config/             env, database, CORS, security
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── routes/
│   ├── middleware/
│   ├── validators/
│   ├── utils/
│   ├── constants/
│   ├── jobs/
│   ├── integrations/
│   ├── app.js
│   └── server.js
├── tests/
├── docs/
├── prisma7.config.ts
├── .env.example
└── package.json
```

Request flow: routes → middleware → controllers → services → repositories → Prisma / MySQL.

Business APIs are not implemented yet.
