# TaskBoard: a MERN Kanban Task Manager

A full-stack Kanban board where users sign up, create tasks, set priorities and due dates, and move tasks between **To Do**, **In Progress** and **Done** by drag and drop.

Built with MongoDB, Express.js, React.js and Node.js for the Frigga Cloud Labs Software Developer Intern challenge.

> **Live demo:** _add your deployed link here (optional)_
> **Demo video:** _add your video link here_

---

## The problem it solves

Small teams and individuals lose track of work when it lives in chats, notes and memory. TaskBoard gives one simple place to see what is waiting, what is being worked on and what is finished, with priorities and deadlines visible at a glance. Every user has a private board.

## Features

**Accounts**
- Register and log in with email and password (passwords hashed with bcrypt)
- JWT authentication; every task route is protected
- Users can only see and change their own tasks

**Tasks**
- Create, edit and delete tasks (title, description, priority, due date, status)
- Move tasks between columns by **drag and drop**, or with the dropdown on each card (works with a keyboard)
- Priority badges (low, medium, high) and **overdue highlighting**
- Search by title, filter by priority, sort by newest / due date / priority
- Live summary: total, in progress, done and overdue counts

**Quality**
- Input validation on both client (Joi on the server, checks in the forms)
- One central error handler with consistent JSON errors
- Optimistic UI when moving cards, with rollback if the server rejects the change
- Automated API tests (Jest + Supertest)

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express 4, JWT, bcryptjs, Joi, Helmet, CORS, Morgan |
| Frontend | React 18, React Router 6, Axios, Vite |
| Testing | Jest, Supertest, mongodb-memory-server |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages and components] --> Ctx[AuthContext + api.js]
  end
  Ctx -- "HTTP + Bearer JWT" --> App[Express app]
  subgraph Server
    App --> V[validate middleware - Joi]
    V --> A[auth middleware - JWT]
    A --> C[Controllers]
    C --> M[Mongoose models]
    App --> E[Central error handler]
  end
  M --> DB[(MongoDB)]
```

**Request flow:** route → `auth` (who is this?) → `validate` (is the input valid?) → controller (do the work) → model (database). Any error thrown along the way reaches the central error handler, which returns `{ success: false, message, details? }`.

### Folder structure

```
kanban-board/
├── server/
│   ├── src/
│   │   ├── config/db.js              MongoDB connection
│   │   ├── models/                   User.js, Task.js
│   │   ├── routes/                   authRoutes.js, taskRoutes.js
│   │   ├── controllers/              authController.js, taskController.js
│   │   ├── middleware/               auth.js, validate.js, errorHandler.js
│   │   ├── validators/schemas.js     Joi schemas
│   │   ├── utils/                    ApiError, asyncHandler, constants
│   │   ├── app.js                    Express app (used by tests too)
│   │   └── server.js                 starts the server
│   └── tests/                        auth.test.js, tasks.test.js, helpers.js
├── client/
│   └── src/
│       ├── pages/                    AuthPage.jsx, Board.jsx
│       ├── components/               Column, TaskCard, TaskModal, RouteGuards
│       ├── context/AuthContext.jsx   login state
│       ├── utils/date.js             date helpers
│       └── api.js                    Axios instance + error helper
└── docs/CODE_WALKTHROUGH.md          how the code works
```

### Data models

**User** `{ name, email (unique), password (hashed, hidden by default), createdAt, updatedAt }`

**Task** `{ title, description, status: todo | in-progress | done, priority: low | medium | high, dueDate, user → User, createdAt, updatedAt }`

## API reference

All task routes need the header `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account, returns token |
| POST | `/api/auth/login` | Log in, returns token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/tasks` | List tasks. Query: `status`, `priority`, `search`, `sort` (`newest`, `dueDate`, `priority`) |
| GET | `/api/tasks/stats` | Counts per status, total and overdue |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks/:id` | Get one task |
| PUT | `/api/tasks/:id` | Update a task (any subset of fields) |
| PATCH | `/api/tasks/:id/status` | Move a task to another column |
| DELETE | `/api/tasks/:id` | Delete a task |

Error format: `{ "success": false, "message": "Validation failed", "details": [{ "field": "title", "message": "title is required" }] }`

Status codes used: `200`, `201`, `400` (invalid input or id), `401` (not logged in / bad credentials), `404` (not found), `409` (email already registered), `500`.

## Setup and installation

**Prerequisites:** Node.js 18+, npm, and MongoDB (local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster).

```bash
git clone <your-repo-url>
cd kanban-board
```

### 1. Backend

```bash
cd server
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Open `server/.env` and set:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/kanban_board   # or your Atlas connection string
JWT_SECRET=any_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Frontend

```bash
cd ../client
npm install
```

No `.env` is needed in development; Vite proxies `/api` to `http://localhost:5000`.

## Running the application

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: React app on http://localhost:5173
cd client
npm run dev
```

Open http://localhost:5173, create an account and add your first task.

### Running the tests

```bash
cd server
npm test
```

By default the tests start an in-memory MongoDB (downloaded once on first run), so they never touch your real data. To use your own MongoDB instead:

```bash
TEST_MONGO_URI=mongodb://127.0.0.1:27017/kanban_test npm test
```

## Testing and debugging

**Automated (Jest + Supertest):** registration, login, duplicate email, token checks, task CRUD, default values, status moves, filters, search, sorting, stats, malformed ids, malformed JSON, unknown routes, and isolation between users (one user cannot read, edit or delete another user's task).

**Manual workflows checked in the browser:** register → login → create task → drag between columns → edit → delete → filter/search → refresh page (session persists) → log out.

**Bugs found and fixed while building** _(replace or extend with your own real ones)_:
- _example: search text containing regex characters (`.*`) matched every task. Fixed by escaping the search string before using it in a Mongo regex, with a test._
- _example: due dates shifted by one day in some time zones. Fixed by always treating them as UTC dates (`utils/date.js`)._

## Known limitations

- No refresh tokens; the JWT lasts 7 days and is kept in `localStorage` (simple, but an `httpOnly` cookie would be safer against XSS).
- No rate limiting on the login route.
- Cards cannot be re-ordered within a column, only moved between columns.
- "Overdue" is calculated using UTC dates, so the count can differ by a few hours from local time near midnight.
- Search is a case-insensitive title match, not full-text search.
- Drag and drop uses the browser's native API, which does not work on touch screens; the dropdown on each card is the mobile alternative.
- There are no automated front-end tests.

## Screenshots

_Add your own screenshots to a `screenshots/` folder and link them here._

| Login | Board | New task |
|---|---|---|
| ![login](screenshots/login.png) | ![board](screenshots/board.png) | ![modal](screenshots/modal.png) |

## AI development experience: Code0

> **Fill this section in with what you actually did.** The challenge asks for 3 to 5 real activities, what Code0 did, what you checked yourself, and the outcome. Honest, specific notes score better than polished ones.

I used the **Code0 VS Code extension** while working on this project. Notes on specific tasks:

### 1. _Task name (e.g. "Explaining the auth middleware")_
- **What I asked Code0:** _the prompt or request_
- **What it did / how it helped:** _summary_
- **What I verified independently:** _e.g. ran the test, read the code, tried a bad token in Postman_
- **Outcome:** _what changed in the project_

### 2. _Task name_
- **What I asked Code0:**
- **What it did / how it helped:**
- **What I verified independently:**
- **Outcome:**

### 3. _Task name_
- **What I asked Code0:**
- **What it did / how it helped:**
- **What I verified independently:**
- **Outcome:**

_(Add up to two more.)_

**Overall reflection:** _what Code0 was good at, where it was wrong or needed correction, and what I learned._

## License

MIT
