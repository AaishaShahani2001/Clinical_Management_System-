# Clinical Management System — Frontend

React application built with Vite and JavaScript.

## Scripts

- `npm install` — install dependencies
- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run preview` — preview the production build
- `npm run lint` — run ESLint

## Environment

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL`. The Axios client in `src/services/api.js` uses that value as its base URL.

## Source layout

- `src/components` — shared and project-specific UI
- `src/layouts` — application shells
- `src/features` — feature modules
- `src/pages` — route-level pages
- `src/routes` — route configuration
- `src/services` — API clients
- `src/styles` — Tailwind entry point and design tokens

## Run (quick start)

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Demo logins (auth runs on localStorage while `VITE_USE_MOCK_AUTH=true` in `.env`):

| Tab | Email | Password |
| --- | --- | --- |
| Clinical Staff | dr.perera@gmail.com | Doctor@12345 |
| Patient | patient@gmail.com | Patient@12345 |
| Receptionist | reception@gmail.com | Reception@123 |

To use the real auth API set `VITE_USE_MOCK_AUTH=false` and adjust the endpoints in `src/services/authService.js`.

## Routes

- Public: `/login`, `/register`, `/forgot-password`, `/reset-password`
- Doctor: `/doctor/dashboard`, `/doctor/appointments`, `/doctor/appointments/:id`, `/doctor/consultations`, `/doctor/consultations/:id` (use `new` to create), `/doctor/consultations/:id/diagnosis`, `/doctor/history`
- Patient: `/patient/dashboard` (other patient menu items are placeholders)
