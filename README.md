# JobTrack – Job Application Tracker

JobTrack is a MERN application for keeping job applications, interview progress, and follow-up notes in one place. The React dashboard talks to an Express REST API, which validates and stores application records in MongoDB through Mongoose.

## Architecture

```text
client/                         React 19 + Vite
  src/api/applications.js       Axios requests and API error messages
  src/components/               Dashboard stats, application list and form
  src/App.jsx                   Dashboard state, search and CRUD interactions
server/                         Express 5 + Mongoose
  src/server.js                 Environment setup, database connection, startup
  src/app.js                    Middleware and API routes
  src/config/db.js              MongoDB connection
  src/models/JobApplication.js  Schema, defaults and validation
  src/routes/                   REST endpoint declarations
  src/controllers/              Request handling and persistence
  src/middleware/               Not-found and API error responses
  src/utils/                    Search and status query construction
```

The application model contains `companyName`, `role`, `location`, `applicationDate`, `status`, and `notes`. Status is one of `Applied`, `Interview`, `Selected`, or `Rejected`; created and updated timestamps are maintained by Mongoose.

## Requirements

- Node.js 20 or newer and npm
- A MongoDB Atlas cluster, database user, and network access configured for your development machine

## Local setup

1. Install dependencies:

   ```sh
   npm --prefix server install
   npm --prefix client install
   ```

2. Copy `server/.env.example` to `server/.env` and replace the example `MONGODB_URI` with your MongoDB Atlas connection string. Never commit `.env` or paste a real database URI into documentation or source code. URL-encode special characters in the database password.

3. Optionally copy `client/.env.example` to `client/.env`. The API uses the Vite development proxy by default. Change `API_PROXY_TARGET` if the backend is listening somewhere other than `http://localhost:5000`; set `VITE_API_BASE_URL` only when the API should be accessed at a different base URL.

4. Start the API and frontend in separate terminals:

   ```sh
   npm --prefix server run dev
   npm --prefix client run dev
   ```

   Open the local URL printed by Vite. The API listens on port `5000` by default and exposes `GET /api/health` for a basic readiness check. The API exits with a clear message when `MONGODB_URI` is missing or MongoDB cannot be reached.

## Environment variables

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | Server | Required | MongoDB Atlas connection string |
| `PORT` | Server | `5000` | API listening port |
| `CLIENT_ORIGIN` | Server | `http://localhost:5173` | Allowed browser origin for CORS |
| `API_PROXY_TARGET` | Vite dev server | `http://localhost:5000` | Backend target for `/api` requests |
| `VITE_API_BASE_URL` | Browser build | `/api` | Axios API base URL |

Only the server should receive the MongoDB URI. Do not use a `VITE_` variable for secrets: Vite exposes those values to browser code.

## REST API

All endpoints are under `/api`. Successful collection responses use `{ "applications": [...] }`; a single record response uses `{ "application": {...} }`. Errors return `{ "message": "..." }`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API readiness response |
| `GET` | `/applications` | List applications; optional `search` matches company or role and `status` filters by status |
| `GET` | `/applications/stats` | Total, applied, interview, selected, and rejected counts |
| `POST` | `/applications` | Create an application |
| `GET` | `/applications/:id` | Read one application |
| `PUT` / `PATCH` | `/applications/:id` | Update editable application fields |
| `PATCH` | `/applications/:id/status` | Update status |
| `DELETE` | `/applications/:id` | Delete an application |

Create and update requests accept JSON with the application fields. Company, role, and location are required; status and field lengths are validated by the Mongoose schema. Search treats input as literal text rather than a regular expression.

## Checks

Run the backend model/query tests and the client lint and production build:

```sh
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

For an Atlas-backed manual check, start both services and try creating an application, editing its details, changing status, deleting it, searching by company and role, filtering by each status, and confirming dashboard counts change after each operation. Also submit an incomplete form and verify that validation feedback is shown; test the API-unavailable state by stopping the server. These manual checks use your own Atlas data and credentials.

## Understanding the UI flow

`App.jsx` owns the dashboard state and coordinates requests. `api/applications.js` is the only browser module that knows endpoint paths. `ApplicationForm` handles browser-side required-field validation and provides the same form for create and edit; `ApplicationList` renders records and status actions; `DashboardStats` displays the API's aggregate counts. On the server, routes map HTTP paths to controller functions, controllers allow-list writable fields and coordinate database queries, and the Mongoose model enforces persistence-level validation.
