# JobTrack — Job Application Tracker

> A secure MERN job application tracker with private accounts, interview scheduling, follow-ups, and application analytics.

## Table of Contents

1. [Project Description](#1-project-description)
2. [Features and Functionality](#2-features-and-functionality)
3. [Technologies Used](#3-technologies-used)
4. [Application Architecture](#4-application-architecture)
5. [Setup and Installation](#5-setup-and-installation)
6. [Running the Application](#6-running-the-application)
7. [Screenshots](#7-screenshots-and-demo)
8. [AI Development Experience — Code0](#8-ai-development-experience--code0)
9. [Specific Tasks Done with Code0](#9-specific-tasks-done-with-code0)
10. [REST API Reference](#10-rest-api-reference)
11. [Deployment Notes](#11-deployment-notes)
12. [Known Limitations](#12-known-limitations)

---

## 1. Project Description

JobTrack is a MERN application for organising a personal job search. Users create an account, complete a private job-seeker profile, and track their applications, statuses, interviews, follow-ups, and notes by hand. Each application and its activity belongs only to the signed-in user.

Job details are entered by the user. JobTrack does **not** import applications from LinkedIn, Naukri, Indeed, or other job boards.

---

## 2. Features and Functionality

**Accounts and profile**
- Private registration, sign-in, and session-based authentication
- Profile: name, email, phone, location, current role, target roles, LinkedIn, and portfolio

**Application tracking**
- Create, edit, search, filter, paginate, and delete applications
- Fields: company, role, location, application date and time, status, source, job URL, and notes
- The date and time default to the current local time when you add an application
- Type-ahead suggestions for company, role, and location, taken from your own saved applications (you can still type new values)

**Activity and scheduling**
- Schedule interviews and follow-ups
- Add timestamped notes to each application's timeline
- See upcoming interviews and follow-ups in one view

**Analytics**
- Count of applications in each status
- Number of applications per month over the last 12 months

**Privacy and security**
- Each user's applications and suggestions are kept separate from other accounts
- Passwords are hashed with bcrypt, the session cookie is HttpOnly, and CSRF checks and rate limiting are in place

---

## 3. Technologies Used

| Layer | Stack |
| --- | --- |
| Frontend | React 19, Vite, Axios, lucide-react |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB Atlas |
| Auth & Security | express-session, connect-mongo, bcryptjs, CORS, CSRF checks, express-rate-limit |
| Testing & Quality | Node.js test runner, Oxlint |

---

## 4. Application Architecture

### System overview

```mermaid
flowchart LR
    subgraph Client["🖥️ Frontend — React 19 + Vite"]
        UI["Components<br/>(auth, profile, applications,<br/>timeline, analytics, upcoming)"]
        APP["App.jsx<br/>(signed-in state)"]
        AX["api/ — Axios helpers"]
        UI --> APP --> AX
    end

    subgraph Server["⚙️ Backend — Express 5 REST API"]
        MW["middleware/<br/>CORS · CSRF · rate limit · auth"]
        RT["routes/"]
        CT["controllers/"]
        UT["utils/<br/>queries · analytics"]
        MD["models/<br/>Mongoose schemas"]
        MW --> RT --> CT
        CT --> UT
        CT --> MD
    end

    subgraph DB["🗄️ MongoDB Atlas"]
        COL["users (profile fields)<br/>applications · embedded activities"]
        SES["sessions<br/>(connect-mongo)"]
    end

    AX -- "HTTPS + HttpOnly session cookie" --> MW
    MD --> COL
    MW -. "session lookup" .-> SES
```

### Project structure

```text
jobtrack/
├── client/                     # React 19 + Vite frontend
│   ├── src/
│   │   ├── api/                # Axios helpers (base URL, error mapping)
│   │   ├── components/         # Account, profile, application, timeline,
│   │   │                       # analytics, and upcoming-activity UI
│   │   └── App.jsx             # Signed-in state and dashboard actions
│   ├── .env.example
│   └── vite.config.js          # /api proxy → API_PROXY_TARGET
│
├── server/                     # Express 5 REST API
│   ├── src/
│   │   ├── app.js              # Combines middleware and routes
│   │   ├── routes/             # Endpoint mapping
│   │   ├── controllers/        # Request handling
│   │   ├── models/             # Mongoose schemas
│   │   ├── middleware/         # Auth, CSRF, CORS, rate limiting
│   │   └── utils/              # Bounded queries and analytics
│   └── .env.example
│
└── screenshots/
```

### Request lifecycle

```text
Browser ──► CORS check ──► CSRF / Sec-Fetch-Site check ──► Rate limiter
        ──► Session auth (protected routes; MongoDB store) ──► Route ──► Controller
        ──► Mongoose validation ──► MongoDB Atlas (owner-scoped query)
        ◄── JSON response  { ... } or { "message": "..." }
```

Health, registration, and login are public routes; the session-auth step shown above applies to protected API routes.

### Authentication flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Express API
    participant M as MongoDB

    B->>A: POST /api/auth/login
    A->>M: Find user, verify bcrypt hash
    A->>A: Regenerate session ID
    A->>M: Store session
    A-->>B: Set-Cookie (HttpOnly, Secure in prod, SameSite=Lax)
    B->>A: GET /api/applications (cookie)
    A->>M: Load session → query by owner
    A-->>B: Only this user's applications
```

- Sessions live on the server in MongoDB. The browser only holds an HttpOnly cookie.
- SameSite defaults to `Lax`. `Strict` is supported, and `None` is allowed only in production over HTTPS.
- CORS accepts only the configured `CLIENT_ORIGIN`. State-changing requests with a different `Origin` are rejected. A cross-site request without an `Origin` is rejected using Fetch Metadata; the exact configured origin remains allowed for split frontend/API deployments using HTTPS and `SameSite=None`.

---

## 5. Setup and Installation

### Requirements

- Node.js **20.19.0+** and npm (required by Mongoose 9)
- A MongoDB Atlas cluster, a database user, and network access set up for your machine

### Step 1 — Install dependencies

```sh
cd server
npm install
cd ../client
npm install
```

### Step 2 — Configure the server environment

Copy `server/.env.example` to `server/.env`, then set:
- `MONGODB_URI` to your Atlas connection string (URL-encode any special characters in the password)
- `SESSION_SECRET` to a random string of at least 32 characters

To generate a secret:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

> ⚠️ Never commit `.env`, and never put a real database URI or session secret in source code or documentation.

### Step 3 — Configure the client (optional)

Copy `client/.env.example` to `client/.env` only if you need to:
- change `API_PROXY_TARGET`, if the backend is not running at `http://localhost:5000`
- set `VITE_API_BASE_URL`, if the API is served from a different base URL

### Environment variables

| Variable | Used by | Default | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | Server | Required | MongoDB Atlas connection string |
| `SESSION_SECRET` | Server | Required | Signs session cookies (≥ 32 chars) |
| `SESSION_COOKIE_SAME_SITE` | Server | `lax` | `lax`, `strict`, or `none` (`none` needs production HTTPS) |
| `PORT` | Server | `5000` | API port |
| `CLIENT_ORIGIN` | Server | `http://localhost:5173` | Browser origin allowed by CORS |
| `API_PROXY_TARGET` | Vite dev server | `http://localhost:5000` | Where `/api` requests are sent |
| `VITE_API_BASE_URL` | Browser build | `/api` | Axios base URL |

> Only the server should receive the MongoDB URI. Never put a secret in a `VITE_` variable, because Vite exposes those values to browser code.

---

## 6. Running the Application

Start the API and the frontend in **two separate terminals**:

```sh
npm --prefix server run dev
npm --prefix client run dev
```

- Open the local URL that Vite prints.
- The API runs on port `5000` by default.
- `GET /api/health` is a basic readiness check.
- If the database or session configuration is missing, the API exits with a clear message.

### Tests and quality checks

Run these from the repository root:

```sh
npm --prefix server test
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build
npm audit --prefix server
```

**Latest results**

| Check | Result |
| --- | --- |
| Backend tests | ✅ 37 passed; optional MongoDB integration test skipped |
| Frontend tests | ✅ 8 passed |
| Frontend lint | ✅ Passed |
| Production build | ✅ Passed |
| `npm audit` (server and client) | ✅ 0 vulnerabilities |

The optional MongoDB HTTP integration test is not required to install or run the application. The reported backend result reflects the standard suite; the database-backed test was skipped.

---

## 7. Screenshots and Demo

### Dashboard
![JobTrack dashboard](screenshots/dashboard.png.png)

### Profile setup
![Profile setup](screenshots/03-profile-setup-execution.png.png)

### Short feature walkthrough

1. Register and complete your private job-seeker profile.
2. Add an application with its source, job link, application date, and notes.
3. Edit the application to add an interview date or follow-up reminder, then update its status.
4. Open the activity timeline to add a note; use search, status filters, and pagination to find applications.
5. Review the dashboard's status totals, monthly application chart, and upcoming activities.

### Development screenshots

| Repository analysis | Code0 development interaction |
| --- | --- |
| [View screenshot](screenshots/01-repository-analysis.png.png) | [View screenshot](screenshots/02-code0-interaction.png.png) |

| Code changes and approval | Test run |
| --- | --- |
| [View screenshot](screenshots/04.code0-code%20changes%20And%20approval.png) | [View screenshot](screenshots/05.test%20with%20code0.png) |

[View the CodeZero project dependency graph](screenshots/07.graph.png)

---

## 8. AI Development Experience — Code0

Code0 was used as an AI coding assistant to:
- inspect the existing project before changing it
- implement focused changes
- investigate bugs
- run tests

I reviewed every change against the current code and verified it with the project's checks. Code0 was **not** treated as a substitute for testing or independent review. The existing project was extended rather than rebuilt, and the earlier work and screenshots were kept.

---

## 9. Specific Tasks Done with Code0

| # | Task | How Code0 was used | What I checked independently | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Repository architecture review | Inspected the MERN structure, working tree, and existing features before extending them | Reviewed `git status`, routes, controllers, models, and React components | The existing app was improved, not rebuilt, and earlier work and screenshots were kept |
| 2 | Backend security and API improvements | Implemented session/CSRF protection, owner-scoped CRUD, validation, pagination, analytics, activity endpoints, and generic error responses | Backend unit and controller tests (37 passed, 1 skipped); `npm audit` reported 0 vulnerabilities | Security and API behaviour have automated test coverage |
| 3 | Dashboard and workflow improvements | Connected application management, interview and follow-up scheduling, timeline notes, analytics, and upcoming activities | Frontend tests (8 passed), lint, and production build | Working tracking workflows were added within the existing design |
| 4 | Suggestions and date/time debugging | Replaced browser-dependent suggestions with an account-scoped type-ahead list; set the default application date/time to the current local time | Added tests for owner-scoped suggestions and local date/time serialisation | Suggestions come only from the user's own records, and new applications start at the current local time |
| 5 | Regression tests and documentation | Added focused regression tests and wrote this README | Re-ran all tests, lint, and the build; confirmed the screenshot files exist | The README reflects the current implementation |

---

## 10. REST API Reference

All endpoints are under `/api`. Errors return `{ "message": "..." }`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Readiness check |
| `POST` | `/auth/register` | Register (returns 202 with a generic response that doesn't reveal whether the email exists) |
| `POST` | `/auth/login` | Sign in and start a session |
| `POST` | `/auth/logout` | End the session |
| `GET` | `/auth/me` | Current user's safe account and profile data |
| `GET` | `/profile` | Read the profile |
| `PUT` | `/profile` | Create or update the profile |
| `GET` | `/applications` | List your applications (`search`, `status`, `page`, `limit`) |
| `GET` | `/applications/stats` | Status counts and the last 12 months of activity |
| `GET` | `/applications/suggestions` | Your distinct company, role, and location values |
| `GET` | `/applications/upcoming` | Interviews for applications marked Interview and follow-ups for active Applied or Interview applications (`days` ≤ 90) |
| `POST` | `/applications` | Create an application |
| `GET` | `/applications/:id` | Read one application |
| `PUT` / `PATCH` | `/applications/:id` | Update an application |
| `PATCH` | `/applications/:id/status` | Update the status |
| `POST` | `/applications/:id/activities` | Add a timeline note |
| `DELETE` | `/applications/:id` | Delete an application |

**Rules**
- Every endpoint except health, register, and login needs the session cookie.
- The profile requires name, phone, location, current role, and at least one target role. LinkedIn and portfolio links are optional HTTPS URLs.
- Allowed sources are `LinkedIn`, `Naukri`, `Indeed`, `Company Website`, and `Other`. Company, role, location, and date are required.
- Pagination defaults to 10 items per page, with a maximum of 100. Search and status filters can be combined.
- The list response format is `{ "applications": [...], "pagination": { "page", "limit", "total", "totalPages" } }`.
- Password hashes are never returned.

**Rate limits (per 15 minutes)**
- Registration: 20 attempts per IP
- Login: 20 attempts per IP and 10 per normalised email

**Legacy data:** applications created before per-user accounts existed have no owner. They are deliberately left untouched and are not shown to any account. Don't assign them to a user without verifying who owns them.

---

## 11. Deployment Notes

- `render.yaml` defines a free Render web service for the API and a free Render static site for the client. In Render, create a Blueprint from this repository and provide `MONGODB_URI` when prompted. Render generates `SESSION_SECRET`.
- Create or use a MongoDB Atlas cluster and database user. In Atlas Network Access, allow the Render API service's outbound IP ranges for its selected region; your development machine's IP does not allow the hosted service to connect. Do not allow `0.0.0.0/0`.
- The Blueprint uses `https://jobtrack-api-j2h6.onrender.com` and `https://jobtrack-web-ijyy.onrender.com`. If Render assigns different URLs, update `CLIENT_ORIGIN` on the API service and `VITE_API_BASE_URL` on the static site, then redeploy the client.
- Render's hosted subdomains are cross-site for browser cookie purposes. The Blueprint sets `SESSION_COOKIE_SAME_SITE=none`; with `NODE_ENV=production`, the session cookie is also `Secure`. Browsers that block third-party cookies may still prevent sessions from working. For a more reliable production setup, use custom API and frontend domains under the same registrable domain, such as `api.example.com` and `app.example.com`, and use `SESSION_COOKIE_SAME_SITE=lax`.
- Render's free web service spins down after a period without traffic, so its first request afterward can be slow. The free tier is intended for hobby projects and is not an always-on production deployment.

> The production deployment has not been exercised or verified yet. Keep `.env` files and database credentials out of Git; `MONGODB_URI` belongs only in the API service's environment, never in a `VITE_` variable.

---

## 12. Known Limitations

- The rate limiter stores its data in memory, so running several API instances needs a shared store.
- The optional MongoDB HTTP integration test is skipped in the standard test run; it is not required to run the application.
- Frontend tests cover API error mapping, saved-value suggestion filtering, and date/time serialisation, but they don't render React components yet.
- Interview notifications, job-board imports, and a verified live deployment are out of scope.
- An earlier dependency audit found 4 advisories. They were resolved by upgrading `connect-mongo` to v6 (with the MongoDB 7.9 driver) and replacing `nodemon` with Node's built-in `--watch`; the latest server and client audits each report 0 vulnerabilities. Re-run audits after dependency changes.

---

**Topics:** `mern` `react` `vite` `nodejs` `express` `mongodb` `mongoose` `job-tracker` `job-search` `portfolio-project`