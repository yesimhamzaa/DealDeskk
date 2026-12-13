# DealDesk

**An Estate Agent Record System with automatic buyer-to-property matching.**

Property dealers keep listings and buyers in notebooks and WhatsApp, so good matches get missed.
DealDesk records properties, clients (buyers/tenants) and viewings, and then does the part dealers do by memory:

- **Auto-match:** save a client's requirements (budget, city, type, bedrooms) and the system finds every fitting property.
  Add a new property and it finds every waiting client.
- **Live alerts to the whole agency (WebSockets):** if one agent lists a house that fits a client of a colleague, the colleague sees
  a "New match" banner immediately. Lists update live on every screen.
- **One-click WhatsApp share** of a listing.
- **Agency workspaces:** each agency only sees its own data. The first user of an agency is the manager, later users are agents.

**Stack:** React (Vite) · Node.js + Express · MongoDB + Mongoose · Socket.io (WebSockets) · JWT auth · Docker · Mocha + Chai · GitHub Actions

## Run it

### Option A: Docker (the whole distributed system, one command)
```
docker compose up --build
```
Open http://localhost:8081 (the compose file maps the client to 8081 and the server to 5001 so it does not clash with other software; change the left-hand numbers in `docker-compose.yml` if you prefer 8080 and 5000). Three containers start: `client` (Nginx), `server` (Node), `database` (MongoDB).

### Option B: local development (3 terminals)
```
# 1. database: a local MongoDB, or a container:
docker run -d -p 27017:27017 mongo:7

# 2. server
cd server
npm install
npm run dev            # http://localhost:5000  (settings are in server/.env)

# 3. client
cd client
npm install
npm run dev            # http://localhost:5173
```

### Option C: Public deployment (Vercel + Render + MongoDB Atlas)
- **Database:** MongoDB Atlas (free M0 cluster). Copy its connection string.
- **Backend:** Render web service, Root Directory `server`, build `npm ci`, start `npm start`. Environment: `MONGO_URI` (Atlas string), `JWT_SECRET` (long random text), `CLIENT_ORIGIN` (the Vercel address, no trailing slash). Check `/api/health`.
- **Frontend:** Vercel project, Root Directory `client`. Environment: `VITE_API_URL` = the Render address. WebSockets connect straight to Render (Vercel cannot hold them open).
- **Demo-only build (no backend):** set `VITE_DEMO=true` in Vercel instead. Data then lives in each browser (`client/src/demo/`); log in with `manager@demo.com` or `agent@demo.com` (password `demo1234`).

### Try it (2 browsers)
1. Browser 1: register "Sara" with agency "Prime Estates" (she becomes **manager**).
2. Browser 2 (private window): register "Omar" with the same agency name (he becomes an **agent**).
3. Omar: Clients tab, add a client who wants to buy a house in Lahore, budget 5M to 9M, 3+ bedrooms.
4. Sara: Properties tab, add a 3-bed house in Lahore for 8M.
5. Omar's screen shows the **New match** banner at once, without refreshing.

## Folder map
```
dealdesk/
  docker-compose.yml          runs client + server + database
  .github/workflows/ci.yml    CI pipeline (lint, tests, coverage, build, docker build)
  .github/workflows/cd.yml    CD: publishes the two Docker images to ghcr.io after CI passes on main
  .github/dependabot.yml      weekly pull requests for out-of-date dependencies
  server/
    src/server.js             starts DB connection, HTTP server and WebSocket server
    src/app.js                Express app: middleware + routes (exported for tests)
    src/config/db.js          mongoose.connect
    src/config/socket.js      Socket.io: JWT check, agency rooms, emitToAgency()
    src/models/               User, Property, Client, Viewing (Mongoose schemas)
    src/routes/               URL -> controller mapping
    src/controllers/          property/client/viewing controllers (small, use the factory), auth, match
    src/utils/crudFactory.js  builds list/get/create/update/delete for ANY model (DRY)
    src/utils/matching.js     the match engine (pure function)
    src/services/matchService.js  finds matches in the DB and sends the live alert
    src/middleware/           auth.js (protect, restrictTo), errorHandler.js
    tests/unit/               no database needed
    tests/integration/        real Express + in-memory MongoDB
  client/
    src/api.js                ALL HTTP calls (fetch) live here
    src/socket.js             opens the WebSocket
    src/context/              AuthContext (who is logged in), SocketContext (the live connection)
    src/hooks/useLiveList.js  loads a list over HTTP, then keeps it live from WebSocket events
    src/pages/                AuthPage, Dashboard (tabs), Properties, Clients, Viewings, Team
    src/components/Alerts.jsx the "New match" banners
    nginx.conf                serves React and forwards /api and /socket.io to Node
```

## API (REST)
| Method | URL | Who | Does |
|---|---|---|---|
| POST | /api/auth/register | anyone | create account (first user of an agency = manager), returns JWT |
| POST | /api/auth/login | anyone | returns JWT |
| POST | /api/auth/forgot-password | anyone | creates a single-use reset link (valid 15 minutes). No mail server: the link is printed in the server log (`docker compose logs server`) |
| POST | /api/auth/reset-password/:token | anyone with the link | sets a new password |
| GET | /api/auth/me | logged in | current user |
| GET | /api/auth/team | manager | everyone in the agency |
| GET, POST | /api/properties | logged in | list (filters: purpose, type, city, status) / create |
| GET, PUT, DELETE | /api/properties/:id | logged in (edit/delete: creator or manager) | read / update / delete |
| GET | /api/properties/:id/matches | logged in | clients who want this property |
| GET, POST | /api/clients | logged in | list / create |
| GET, PUT, DELETE | /api/clients/:id | logged in (edit/delete: creator or manager) | read / update / delete |
| GET | /api/clients/:id/matches | logged in | properties that fit this client |
| GET, POST | /api/viewings | logged in | list / schedule |
| GET, PUT, DELETE | /api/viewings/:id | logged in (edit/delete: creator or manager) | read / update / delete |

CRUD entities: **Properties**, **Clients**, **Viewings** (plus Users with register/login).

## How the client talks to the server (explain this in class and in the report)

**1. HTTP (REST API) for reading and changing data.**
A click runs a handler in a React page, for example `handleSubmit` in `Properties.jsx`.
It calls `api.create("properties", form)` from `client/src/api.js`, which uses the shared `request()` helper.
`request()` calls `fetch()` with the method (GET/POST/PUT/DELETE), the header `Content-Type: application/json`,
the JWT in `Authorization: Bearer <token>`, and the body turned into text with `JSON.stringify`.
The request reaches Express (`app.js`). `express.json()` turns the body into `req.body`.
The URL `/api/properties` is matched in `propertyRoutes.js`. The `protect` middleware checks the JWT and sets `req.user`.
The handler comes from `crudFactory.js`: it keeps only the allowed fields (`pick`), adds the user's agency and id,
saves with Mongoose (`Model.create`), and MongoDB stores the document. The server answers with `res.json(...)`.
`request()` parses the JSON, and the page updates its state so React re-renders.

**2. WebSockets (Socket.io) for live updates between different users.**
After login, `SocketContext.jsx` calls `connectSocket()` and sends the JWT in `auth`.
In `config/socket.js` the `io.use` middleware verifies the token and the user's agency, and the connection joins the room `agency:<name>`.
Whenever the factory saves, updates or deletes something it calls `emitToAgency(agency, "property:created", doc)`.
Every connected user of that agency receives it. `useLiveList.js` listens for `property:created / updated / deleted`
and updates the list in state, so other users' screens change without a refresh.
After a property or client is saved, `matchService.js` runs the match engine and, if something fits,
emits `match:found`. `Alerts.jsx` listens for it and shows the banner.

**3. Docker/Nginx path.** The browser only talks to Nginx (port 8080). Nginx serves the React files and forwards
`/api/*` and `/socket.io/*` to the `server` container. The server reaches MongoDB at `mongodb://database:27017`
(`database` is the compose service name). In local development the Vite dev server does the same forwarding.

## Design notes (for the Design section of the report)
- **MVC-style layers:** models (data), controllers (logic), routes (URLs), React pages (views).
- **DRY:** `crudFactory.js` replaces three near-identical controllers. `asyncHandler`, `pick`, `api.js` and `useLiveList` remove repetition.
- **Pure function for business logic:** `matching.js` has no database, so every rule is unit tested directly.
- **Agency isolation:** every query includes `agency: req.user.agency`.
- **Roles:** the server decides the role at registration. The client cannot ask to be manager.

## Security
- Passwords hashed with bcrypt (`User.js`). The hash is never returned (`select: false`).
- JWT login on both HTTP and WebSocket. Role checks (`restrictTo`) and creator/manager rules for edit and delete.
- Password reset: a random token is emailed (here: logged); only its SHA-256 hash is stored, it expires after 15 minutes and works once. The forgot-password answer is identical for known and unknown emails.
- Mass-assignment protection: only whitelisted fields are accepted from the request body.
- **Known limitations (good for the Evaluation section):** anyone who knows an agency's name can register into it (a real product would use invitation codes); password reset does not send email and is not rate-limited.

## Tests
```
cd server
npm run test:unit      # 29 unit tests, no database needed
npm test               # unit + integration (downloads an in-memory MongoDB the first time)
npm run coverage:all    # same tests with a coverage table (c8)
npm run lint           # static analysis (ESLint)
cd ../client && npm test
```
Integration tests cover: register/login, first user = manager, agency isolation, creator vs manager permissions, CRUD for all three entities, the match endpoints, and viewing ownership checks.

## Mapping to the coursework report (D1)
- **Requirements:** users are property dealers and agents. Benefit over notebooks/WhatsApp: automatic matching, shared inventory, live alerts.
- **Design:** component diagram (Browser, Nginx, Node, MongoDB). Class diagram (User, Property, Client, Viewing). Describe MVC, DRY, the factory and the pure match function.
- **Testing:** pick 2-3 tests, for example `matching.test.js` (unit), `crudFactory.test.js` (unit with a fake model) and `properties.test.js` (integration). Add a manual test plan and a usability test with 3-5 real dealers/agents (record number of users, protocol, results, changes made, ethics).
- **DevOps:** explain `.github/workflows/ci.yml`, `.github/workflows/cd.yml` and `docker-compose.yml`.
- **Evaluation:** what worked, what didn't (e.g. the agency-name limitation), lessons.

## Roadmap if you turn it into a product (after the assignment)
Invitation codes for agents, photo uploads, saved WhatsApp message templates, SMS/WhatsApp alerts to clients, AED/PKR currency settings,
monthly subscription per agency, and a public listing page per agency.

## Practice plan (you must be able to explain every line)
1. `server/src/models/*`, `app.js`, `matching.js` (what is a schema, what is middleware, what does the match rule do).
2. `middleware/auth.js` (JWT flow) and `authController.js`.
3. `utils/crudFactory.js` and one small controller + route file.
4. `config/socket.js`, `matchService.js`, then `useLiveList.js` and `Alerts.jsx` (rooms and events).
5. `api.js`, `AuthContext.jsx`, one page such as `Properties.jsx`.
6. Retype a file from memory, then have a friend delete lines for you to restore.
