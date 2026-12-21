# Code walkthrough

Read this before the interview. The challenge says you must be able to explain every part, so make sure each section below makes sense to you. Open the file next to each heading and follow along.

## 1. What happens when you log in

1. `client/src/pages/AuthPage.jsx` collects email and password and calls `login()` from `AuthContext`.
2. `AuthContext` sends `POST /api/auth/login` using the Axios instance in `api.js`.
3. On the server, `routes/authRoutes.js` runs `validate(schemas.login)` first. Joi checks the body. Bad input stops here with a `400`.
4. `controllers/authController.js` finds the user by email. The password field is hidden by default (`select: false`), so it asks for it with `.select('+password')`, then compares with `bcrypt.compare`.
5. If it matches, the server signs a JWT containing the user's id (`jwt.sign`) and returns it.
6. The client saves the token in `localStorage` and stores the user in React state. `Protected` in `RouteGuards.jsx` now lets the user into the board.
7. From then on, an Axios **request interceptor** adds `Authorization: Bearer <token>` to every call.

**Why the same error for unknown email and wrong password?** So an attacker cannot learn which emails are registered.

## 2. How a protected request is checked

`middleware/auth.js` reads the Bearer token, runs `jwt.verify` with `JWT_SECRET`, loads the user from the database, and puts it on `req.user`. If anything is wrong it throws and the error handler returns `401`.

Controllers then always query with `{ _id: req.params.id, user: req.user.id }`. That is what stops user A from opening user B's task: it simply is not found (`404`). There is a test for this in `tests/tasks.test.js`.

## 3. Validation: three layers

| Layer | Where | Purpose |
|---|---|---|
| Browser | `TaskModal.jsx`, `AuthPage.jsx` | Instant feedback |
| Joi | `validators/schemas.js` + `middleware/validate.js` | The real gatekeeper; also strips unknown fields so a client cannot send `user` or `_id` |
| Mongoose | `models/*.js` | Last line of defence (enums, max lengths, required) |

Never trust the browser: anyone can call the API directly with Postman.

## 4. Error handling

Controllers are wrapped in `asyncHandler`, which sends any thrown error to `next()`. `middleware/errorHandler.js` turns each kind into a clean response:

- `ApiError` (thrown by us) → its own status and message
- Mongoose `ValidationError` → `400` with field details
- Mongoose `CastError` (bad ObjectId in the URL) → `400`
- Duplicate key `11000` → `409`
- JWT errors → `401`
- Bad JSON body → `400`
- Anything else → `500` (message hidden in production)

## 5. The task API

- **List** (`getTasks`): builds a filter from `status`, `priority`, `search`. The search text is passed through `escapeRegex` so characters like `.` or `*` are treated as plain text. Sorting by due date and priority is done in JavaScript after the query so tasks without a due date can go last.
- **Stats** (`getStats`): a MongoDB `aggregate` with `$group` counts tasks per status; a second query counts overdue ones.
- **Update** uses `findOneAndUpdate` with `{ new: true, runValidators: true }`. Without `runValidators`, Mongoose skips schema validation on updates.
- **Move** (`PATCH /:id/status`) is a small separate endpoint so moving a card sends only the new status.
- `/stats` is declared before `/:id` in `taskRoutes.js`. Otherwise Express would treat the word "stats" as an id.

## 6. The board on the front end

- `Board.jsx` owns the data: `tasks`, `stats`, filters, and which modal is open.
- Search is **debounced**: typing updates `searchInput` immediately, but the API is only called 300 ms after you stop typing.
- **Drag and drop** uses the browser's native API: `TaskCard` stores the task id with `dataTransfer.setData` on drag start; `Column` calls `preventDefault()` on drag-over (required to allow dropping) and reads the id back on drop.
- **Optimistic update** (`moveTask`): the card moves on screen immediately; the PATCH runs in the background; if it fails, the old list is restored and the error is shown.
- Dates are handled as `YYYY-MM-DD` strings (`utils/date.js`) so a due date never shifts a day because of time zones.

## 7. Tests

`tests/helpers.js` starts an in-memory MongoDB, clears collections after each test, and provides `registerUser`. Tests call the Express `app` directly through Supertest (no real port). `app.js` and `server.js` are separate files for exactly this reason.

## Questions you may be asked

**Why JWT instead of sessions?** Stateless; the API does not need to store sessions, which suits a separate React front end. Trade-off: tokens cannot be revoked easily before they expire.

**Why is the token in localStorage, and is that safe?** It is simple, but readable by any injected script (XSS). An `httpOnly` cookie is safer; I listed it as a limitation.

**Why `select: false` on the password?** So the hash is never returned by accident in a normal query.

**What stops one user reading another's tasks?** Every task query includes the logged-in user's id.

**Why both Joi and Mongoose validation?** Joi gives clear, early errors and strips unknown fields; Mongoose protects the database even if a code path skips Joi.

**How would you add re-ordering inside a column?** Add an `order` number to Task, update it on drop, and sort by it.

**How would you scale this?** Pagination on `GET /tasks`, indexes (already on `user + status`), rate limiting, refresh tokens, caching stats.

**What would you improve with more time?** Front-end tests, teams and shared boards, due-date reminders, activity history.
