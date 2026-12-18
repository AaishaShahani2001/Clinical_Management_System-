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

#        	Email	              Password	
Doctor	    doctor@gmail.com	 doctor@1234	
Patient 	patient@gmail.com	 patient@1234	
