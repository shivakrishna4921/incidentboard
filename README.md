# IncidentBoard

**IncidentBoard** is a full-stack MERN incident management and triage tracker built for DevOps and engineering teams. It replaces scattered outage chat threads with a single workspace to log incidents by severity, filter and search active issues, collaborate via comments, track an automated activity timeline, and monitor live operational metrics.

- **Demo Video:** [Watch 2–3 Minute Walkthrough](https://drive.google.com/file/d/1Mtxa1Lq4cEsVJY2xt3SdQZJ6WxuvCcwx/view?usp=sharing)
- **Public Repository:** https://github.com/shivakrishna4921/incidentboard

---

## Features & Functionality

- **Authentication & Route Protection:** User registration and login with `bcryptjs` password hashing, stateless JWT authentication, persistent sessions via `/api/auth/me`, and protected client/API routes.
- **Incident Lifecycle Management:** Create, view, edit, and delete incidents with severity levels (`Low`, `Medium`, `High`, `Critical`), status workflows (`Open`, `Investigating`, `Resolved`), `resolvedAt` timestamps, and owner/admin modification enforcement (`403` on unauthorized edits/deletes).
- **Search, Filtering & Pagination:** Server-side paginated listing with case-insensitive title search (`q`), status filter, severity filter, and service filter.
- **Discussion & Automated Activity Timeline:** Team-wide commenting on any incident alongside an automatic audit timeline recording creation, status transitions, field updates, and new comments.
- **Operations Dashboard:** Single-query MongoDB `$facet` aggregation displaying total incidents, open/investigating counts, severity/status breakdowns, and the 5 most recent incidents.

---

## Technologies Used

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, Vite, React Router, Axios | Responsive SPA, protected routing, API interceptors |
| **Backend** | Node.js 20, Express 5 | Layered REST API (`routes` -> `controllers` -> `services` -> `models`) |
| **Database** | MongoDB, Mongoose | Document modeling, indexes, `$facet` dashboard aggregation |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS | Stateless token auth, password hashing, HTTP headers |
| **Validation** | Joi | Request body and query schema validation + central error handler |
| **Testing** | Jest, Supertest, `mongodb-memory-server` | Automated API integration tests in isolated in-memory MongoDB |
| **Containers** | Docker, Docker Compose | Multi-container orchestration (`mongo`, `server`, `client`) |

---

## Application Architecture

### Request & Layer Flow
```text
React SPA (Vite) ──[Axios + JWT Bearer]──> Express 5 Router
                                                │
                                    [auth & Joi validate middleware]
                                                │
                                          Controllers (thin HTTP)
                                                │
                                       Services (business rules)
                                                │
                                     Mongoose Models ──> MongoDB
```

### Folder Structure
```text
incidentboard/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/             # Axios instance & auth/401 interceptors
│       ├── components/      # Navbar, ProtectedRoute, IncidentCard, IncidentForm, Filters, Pagination
│       ├── context/         # AuthContext (session restore, login, register, logout)
│       └── pages/           # Login, Register, Dashboard, IncidentList, IncidentDetail
├── server/                  # Node.js + Express REST API
│   ├── src/
│   │   ├── config/          # Fail-fast env loader & MongoDB connection
│   │   ├── controllers/     # Thin HTTP handlers (auth, incidents, stats)
│   │   ├── middleware/      # JWT protect, Joi validate, notFound, central errorHandler
│   │   ├── models/          # User, Incident, Comment, Activity schemas
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic (incidentService, activityService, statsService)
│   │   ├── utils/           # ApiError, asyncHandler, shared constants
│   │   └── validators/      # Joi schemas for auth, incidents, comments, query params
│   └── tests/               # Jest + Supertest integration test suites
├── docs/screenshots/        # UI and Code0 verification screenshots
├── notes/                   # code0-log.md and bug-log.md
└── docker-compose.yml       # Full-stack containerized setup
```

### REST API Endpoints
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | No | Service health check |
| `POST` | `/api/auth/register` | No | Register a new engineer account and return JWT |
| `POST` | `/api/auth/login` | No | Authenticate credentials and return JWT |
| `GET` | `/api/auth/me` | Yes | Return current authenticated user |
| `GET` | `/api/incidents` | Yes | Paginated incidents (`page`, `limit`, `severity`, `status`, `service`, `q`) |
| `POST` | `/api/incidents` | Yes | Create incident and log `created` activity |
| `GET` | `/api/incidents/:id` | Yes | Get incident details, comments, and activity timeline |
| `PUT` | `/api/incidents/:id` | Owner/Admin | Update incident fields/status and log activity |
| `DELETE` | `/api/incidents/:id` | Owner/Admin | Delete incident and cascade-delete comments/activities |
| `POST` | `/api/incidents/:id/comments` | Yes | Add comment and log `comment_added` activity |
| `GET` | `/api/stats` | Yes | Aggregated counts by severity, status, and 5 recent incidents |

---

## Setup & Installation

### Prerequisites
- **Node.js** v20+ and **npm**
- **MongoDB** v7+ running locally on `27017` (or Docker Desktop)

### 1. Clone the Repository
```bash
git clone https://github.com/shivakrishna4921/incidentboard.git
cd incidentboard
```

### 2. Configure Environment Variables
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### 3. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

---

## Instructions to Run

### Option A: Run Locally (Two Terminals)
1. **Start the Backend API (`http://localhost:5000`):**
   ```bash
   cd server
   npm run dev
   ```
2. **Start the React Frontend (`http://localhost:5173`):**
   ```bash
   cd client
   npm run dev
   ```

### Option B: Run with Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`

---

## Testing & Verification

### Automated API Tests
Run the Jest + Supertest integration suite (uses an isolated `mongodb-memory-server` instance):
```bash
cd server
npm test
```
**Coverage (3 suites, 8 tests):**
- `auth.test.js`: Registration (`201`), duplicate email (`409`), short password validation (`400`), invalid login (`401`), unauthorized `/me` (`401`).
- `incidents.test.js`: Incident creation (`201`), validation errors (`400`), severity/status filtering & pagination, non-owner update block (`403`), commenting (`201`), timeline entries, cascade delete, malformed ObjectId (`400`), missing incident (`404`).
- `stats.test.js`: MongoDB `$facet` aggregation counts across severities, statuses, and recent incidents.

---

## Screenshots

| Operations Dashboard | Incident List & Filters |
| :---: | :---: |
| ![Dashboard](docs/screenshots/01-dashboard.png) | ![Incidents](docs/screenshots/02-incidents.png) |

| Incident Detail & Timeline | Mobile Responsive View (375px) |
| :---: | :---: |
| ![Detail](docs/screenshots/03-incident-detail.png) | ![Mobile](docs/screenshots/04-mobile-view.png) |

---

## AI Development Experience (`Code0` VS Code Extension)

I used the **Code0 (`frigga.code0`)** VS Code extension during planning, service-layer review, and frontend state-sync auditing. Every suggestion was independently verified against local tests and browser workflows before committing.

### Activity 1: Architecture & Layering Review
- **Goal:** Validate the `routes` -> `controllers` -> `services` -> `models` separation and design how `incidentService.js` coordinates `Incident` writes with `Activity` timeline entries.
- **How Code0 Helped:** Identified the need for a dedicated `server/src/utils/` folder (`ApiError.js`, `asyncHandler.js`, `constants.js`) and splitting `app.js` from `server.js` so Supertest can import Express without binding a port.
- **Independent Verification & Decision:** Implemented `utils/` and the `app.js`/`server.js` split (commit `2fe6f50`). Pragmatically declined Code0's suggestion for multi-document replica-set transactions because standalone local MongoDB lacks replica-set oplogs, keeping writes sequential for the MVP.

### Activity 2: Backend Service Edge-Case Audit (`incidentService.js` & `statsService.js`)
- **Goal:** Audit pagination math, regex escaping, ownership checks, and empty-collection behavior in the `$facet` aggregation pipeline.
- **How Code0 Helped:** Confirmed that `statsService.js` safely handles empty collections and `$lookup` joins, while uncovering a real bug (`B2`) where updating both `status` and `title` in a single `PUT` request dropped the `updated` activity entry.
- **Independent Verification & Decision:** Patched `updateIncident` to emit both `status_changed` and `updated` timeline records sequentially and verified via API tests. Intentionally rejected Code0's suggestion to restrict `GET /incidents/:id` and comments to owners only, since DevOps teams require shared incident visibility.

### Activity 3: Frontend Race-Condition & State-Sync Review (`IncidentDetail.jsx` & `IncidentList.jsx`)
- **Goal:** Check for stale async requests or duplicate mutations when switching incidents or rapidly toggling status buttons.
- **How Code0 Helped:** Flagged that `loadDetail()` lacked an `AbortController` signal when navigating between incidents mid-flight, and `handleStatusChange` had no busy lock against double-clicks.
- **Independent Verification & Decision:** Added `AbortController` cleanup to `loadDetail` and a `statusUpdating` lock on status buttons, verifying network cancellation in Chrome DevTools.

---

## Bug Log & Known Limitations

### Bugs Identified & Fixed
1. **Express 5 Read-Only `req.query`:** Reassigning `req.query = value` in validation middleware threw a TypeError in Express 5. Fixed by storing validated query parameters on `req.validatedQuery`.
2. **Windows `MongoMemoryServer` Handshake Error:** `mongodb-memory-server` failed to connect on Node 20/Windows due to IPv6 `::1` vs IPv4 binding. Fixed in `server/tests/setup.js` by pinning `ip: '127.0.0.1'` and `directConnection: true`.
3. **Dropped Field-Change Activity on Simultaneous Status Update:** Found during Code0 review; fixed so `PUT /api/incidents/:id` records both `status_changed` and `updated` entries when multiple fields change together.

### Known Limitations
- JWTs are stored in `localStorage` rather than `httpOnly` cookies, and refresh tokens are not implemented.
- Multi-document MongoDB transactions are omitted so the app runs out-of-the-box on standalone MongoDB instances without replica-set configuration.
- Search uses escaped case-insensitive regex matching on `title` rather than a full-text search index.
- Real-time WebSocket push updates and external Slack/email webhooks are out of scope for this version.
- **Pagination:** the server does not clamp out-of-range page numbers, and the list can briefly show stale page info while a new filter loads.
- **Search and service filters** fire a request on every keystroke (no debounce).
- **Error states:** a failed list fetch keeps old items on screen with no retry button, and a failed reload after a successful save on the detail page clears the view instead of showing a retry.
- **Create under active filters:** a new incident may not appear in the list if it doesn't match the filters currently applied.