# JobTrack – Job Application Tracker

JobTrack is a MERN application for keeping job applications, interview progress, and follow-up notes in one place. Each person signs in to a private account, completes a job-seeker profile, and manages only their own applications. The React dashboard talks to an Express REST API, which validates and stores records in MongoDB through Mongoose.

## Architecture

```text
client/                         React 19 + Vite
  src/api/applications.js       Axios requests and API error messages
  src/components/               Account, profile, dashboard stats, application list and form
  src/App.jsx                   Auth state, dashboard state, search and CRUD interactions
server/                         Express 5 + Mongoose
  src/server.js                 Environment setup, database connection, startup
  src/app.js                    Middleware, MongoDB sessions and API routes
  src/config/db.js              MongoDB connection
  src/config/session.js         HttpOnly cookie and Mongo-backed session store
  src/models/User.js            Account credentials and job-seeker profile
  src/models/JobApplication.js  Owner-scoped application schema and validation
  src/routes/                   REST endpoint declarations
  src/controllers/              Request handling and persistence
  src/middleware/               Authentication, not-found and API error handling
  src/utils/                    Search and status query construction
```

The profile includes name, account email, phone, location, current role, target roles, LinkedIn, and portfolio URL. Applications contain `companyName`, `role`, `location`, `applicationDate`, `status`, and `notes`, plus an owner reference. Status is one of `Applied`, `Interview`, `Selected`, or `Rejected`; created and updated timestamps are maintained by Mongoose.

## Requirements

- Node.js 20 or newer and npm
- A MongoDB Atlas cluster, database user, and network access configured for your development machine

## Local setup

1. Install dependencies:

   ```sh
   cd server
   npm install
   cd ../client
   npm install
   ```

2. Copy `server/.env.example` to `server/.env`, set `MONGODB_URI` to your MongoDB Atlas connection string, and set `SESSION_SECRET` to a random secret of at least 32 characters. Generate one with:

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

   Never commit `.env` or paste a real database URI or session secret into documentation or source code. URL-encode special characters in the database password.

3. Optionally copy `client/.env.example` to `client/.env`. The API uses the Vite development proxy by default. Change `API_PROXY_TARGET` if the backend is listening somewhere other than `http://localhost:5000`; set `VITE_API_BASE_URL` only when the API should be accessed at a different base URL.

4. Start the API and frontend in separate terminals:

   ```sh
   npm --prefix server run dev
   npm --prefix client run dev
   ```

   Open the local URL printed by Vite. The API listens on port `5000` by default and exposes `GET /api/health` for a basic readiness check. The API exits with a clear message if the database or session configuration is missing.

## Environment variables

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | Server | Required | MongoDB Atlas connection string |
| `SESSION_SECRET` | Server | Required | Random secret (at least 32 characters) used to sign session cookies |
| `PORT` | Server | `5000` | API listening port |
| `CLIENT_ORIGIN` | Server | `http://localhost:5173` | Allowed browser origin for CORS |
| `API_PROXY_TARGET` | Vite dev server | `http://localhost:5000` | Backend target for `/api` requests |
| `VITE_API_BASE_URL` | Browser build | `/api` | Axios API base URL |

Only the server should receive the MongoDB URI. Do not use a `VITE_` variable for secrets: Vite exposes those values to browser code.

Authentication uses server-side sessions stored in MongoDB. The browser receives an HttpOnly, SameSite=Lax cookie; it is marked Secure in production. Axios sends cookies with requests, and Express allows the configured `CLIENT_ORIGIN`. Do not store passwords or session identifiers in browser storage. Registration hashes passwords with bcrypt before storage. On login or registration, the session identifier is regenerated.

Registration is limited to 20 attempts per IP per 15 minutes. Sign-in is limited to 20 attempts per IP and 10 attempts per normalized email per 15 minutes. These defaults use an in-memory limiter; deployments with multiple API instances should configure a shared rate-limit store.

## REST API

All endpoints are under `/api`. Successful collection responses use `{ "applications": [...] }`; a single record response uses `{ "application": {...} }`. Errors return `{ "message": "..." }`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API readiness response |
| `POST` | `/auth/register` | Create an account and sign in |
| `POST` | `/auth/login` | Sign in and start a private session |
| `POST` | `/auth/logout` | End the current session |
| `GET` | `/auth/me` | Return the signed-in user's safe account/profile data |
| `GET` | `/profile` | Read the signed-in user's profile |
| `PUT` | `/profile` | Complete or edit profile details |
| `GET` | `/applications` | List the signed-in user's applications; optional `search` matches company or role and `status` filters by status |
| `GET` | `/applications/stats` | Counts for the signed-in user's applications |
| `POST` | `/applications` | Create an application owned by the signed-in user |
| `GET` | `/applications/:id` | Read one of the signed-in user's applications |
| `PUT` / `PATCH` | `/applications/:id` | Update an owned application's editable fields |
| `PATCH` | `/applications/:id/status` | Update an owned application's status |
| `DELETE` | `/applications/:id` | Delete an owned application |

Except for health, registration, and login, these endpoints require the session cookie. Profile setup requires name, phone, location, current role, and at least one target role; LinkedIn and portfolio links are optional HTTPS URLs. Create/update requests accept JSON with the application fields. Company, role, and location are required; status and field lengths are validated by the Mongoose schema. Search treats input as literal text rather than a regular expression. Responses never include password hashes.

Applications created before per-user accounts were introduced have no owner. They are intentionally left untouched and will not be shown in signed-in accounts; do not assign old records to a user without verifying who owns them.

## Checks

Run the backend model/query tests and the client lint and production build:

```sh
npm --prefix server test
npm --prefix client run lint
npm --prefix client run build
```

For an Atlas-backed manual check, register two disposable accounts, complete/edit each profile, sign out and sign back in, then create separate applications under each account. Confirm each account sees only its own applications and stats, and cannot read, update, or delete the other account's records. Also try creating an application, changing status, searching/filtering, and verify dashboard counts; submit incomplete forms and check their validation messages. Use disposable test data and remove it after testing.

## Understanding the UI flow

`App.jsx` owns authentication and dashboard state and coordinates requests. `api/applications.js` is the only browser module that knows endpoint paths; cookies keep the session out of browser storage. `AccountPage` handles registration/sign-in, `ProfileSetupPage` collects and edits profile details, and the application components handle tracker workflows. On the server, routes map HTTP paths to controller functions, `requireAuth` resolves the session user, controllers scope database operations to that user, and Mongoose models enforce persistence-level validation.
