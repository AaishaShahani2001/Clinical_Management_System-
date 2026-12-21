# Clinical Management System Backend Architecture

This backend belongs only to the Clinical Management System. It follows a layered REST structure and keeps Prisma 7 / MySQL access behind repositories.

## Request flow

Frontend → API Routes → Middleware → Controllers → Services → Repositories → MySQL (via Prisma)

## API prefix

All versioned endpoints will live under `/api/v1`.

## Response format

Success:

```json
{
  "success": true,
  "message": "Operation completed",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

## Layer responsibilities

| Folder / file | Responsibility |
| --- | --- |
| `src/config/` | Environment, CORS, security, and Prisma database setup |
| `src/routes/` | API endpoints and attached middleware |
| `src/middleware/` | Authentication, authorization, validation, and error handling |
| `src/controllers/` | Request and response handling |
| `src/services/` | Business logic and transaction boundaries |
| `src/repositories/` | Prisma database operations |
| `src/validators/` | Incoming request validation |
| `src/utils/` | Shared helpers and formatters |
| `src/constants/` | Roles, messages, and HTTP status values |
| `src/jobs/` | Scheduled tasks, when required |
| `src/integrations/` | External services such as email or payments |
| `prisma/` | Schema, migrations, and seed data |
| `src/app.js` | Express application configuration |
| `src/server.js` | Process entry point and database startup |

Business modules for Patient, Doctor, Receptionist, Billing Staff, and Admin are intentionally not implemented yet.
