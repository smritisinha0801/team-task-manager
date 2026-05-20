# Team Task Manager 📋

A full-stack web app where teams create projects, assign tasks, and track progress with role-based access (Admin / Member).

**Stack:** Node.js + Express + MongoDB (Mongoose) + React (Vite) + JWT auth
**Deployment:** Railway (single service, frontend served by backend in production)

---

## Features

- **Authentication** — Signup / Login with JWT, bcrypt-hashed passwords
- **Role-Based Access Control**
  - Global roles: `Admin` (can create projects), `Member`
  - Per-project roles: `Admin` (manage tasks & members) and `Member` (update own tasks)
- **Projects** — create, edit, delete; add/remove team members
- **Tasks** — create, assign, update status, set priority and due date
- **Dashboard** — task counts by status, overdue tasks, project totals
- **My Tasks** — personal view of everything assigned to you
- **REST API** with validation (`express-validator`), security headers (`helmet`), CORS, rate limiting on auth endpoints

---

## Repository Structure

```
task-manager/
├── backend/                # Node.js + Express API
│   ├── src/
│   │   ├── models/         # Mongoose schemas (User, Project, Task)
│   │   ├── controllers/    # Route handlers
│   │   ├── routes/         # Express routers
│   │   ├── middleware/     # auth, RBAC, validation, error handler
│   │   ├── utils/          # JWT helper, seed script
│   │   └── server.js       # App entrypoint
│   ├── package.json
│   └── .env.example
├── frontend/               # React + Vite SPA
│   ├── src/
│   │   ├── pages/          # Login, Signup, Dashboard, Projects, ProjectDetail, MyTasks
│   │   ├── components/     # Navbar, badges
│   │   ├── context/        # AuthContext
│   │   ├── api/client.js   # fetch wrapper
│   │   └── App.jsx
│   ├── index.html
│   └── package.json
├── railway.json            # Railway build/deploy config
├── nixpacks.toml           # Node 20 + install/build steps
└── package.json            # Root scripts (install:all, build, start)
```

---

## Local Setup

### Prerequisites
- Node.js 18+
- A MongoDB database (local `mongod`, or free tier on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas))

### 1. Clone and install
```bash
git clone <your-repo-url>
cd task-manager
npm run install:all
```

### 2. Configure environment variables

Create `backend/.env`:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:
```env
PORT=4000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/taskmanager
JWT_SECRET=any-long-random-string-min-32-chars
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
```

### 3. (Optional) Seed demo data
```bash
npm run seed
```
Seeded accounts (password: `password123`):
- `admin@example.com` — Admin
- `bob@example.com` — Member
- `carol@example.com` — Member

### 4. Run in development (two terminals)
```bash
# Terminal 1
npm run dev:backend     # http://localhost:4000

# Terminal 2
npm run dev:frontend    # http://localhost:5173
```

Open http://localhost:5173.

---

## Deploying to Railway 🚂

This project deploys as a **single Railway service** — the Express server serves the built React app in production.

### Step 1 — Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-github-repo>
git push -u origin main
```

### Step 2 — Create a Railway project
1. Go to [railway.app](https://railway.app/new) → **New Project** → **Deploy from GitHub repo**
2. Pick your repo. Railway auto-detects Nixpacks and uses `railway.json` / `nixpacks.toml`.

### Step 3 — Add a MongoDB database
1. In your project → **+ New** → **Database** → **Add MongoDB**
2. Railway provisions an instance and injects `MONGO_URL` into your service.

### Step 4 — Set environment variables
On the web service → **Variables**, add:

| Variable        | Value                                                         |
| --------------- | ------------------------------------------------------------- |
| `NODE_ENV`      | `production`                                                  |
| `JWT_SECRET`    | A long random string (min 32 chars)                           |
| `JWT_EXPIRES_IN`| `7d`                                                          |
| `MONGODB_URI`   | `${{MongoDB.MONGO_URL}}` (reference variable)                 |
| `CORS_ORIGIN`   | `*` (or your custom Railway domain once you have it)          |

`PORT` is auto-provided by Railway — don't set it.

### Step 5 — Generate a public domain
Service → **Settings** → **Networking** → **Generate Domain**. Your app is now live at `https://<name>.up.railway.app`.

### Step 6 — (Optional) Seed production data
From your local machine, run a one-off seed against the production DB:
```bash
MONGODB_URI="<paste the Railway MONGO_URL value>" node backend/src/utils/seed.js
```

---

## API Reference

All endpoints are prefixed with `/api`. Authenticated routes require an `Authorization: Bearer <token>` header.

### Auth
| Method | Path              | Body                                       | Description                                                    |
| ------ | ----------------- | ------------------------------------------ | -------------------------------------------------------------- |
| POST   | `/auth/signup`    | `{ name, email, password, role? }`         | Register. First user is auto-Admin.                            |
| POST   | `/auth/login`     | `{ email, password }`                      | Returns `{ token, user }`                                      |
| GET    | `/auth/me`        | —                                          | Current user                                                   |

### Users
| Method | Path              | Description                                                    |
| ------ | ----------------- | -------------------------------------------------------------- |
| GET    | `/users?q=`       | List/search users (for picking assignees & members)            |

### Projects
| Method | Path                                  | Role          | Description                       |
| ------ | ------------------------------------- | ------------- | --------------------------------- |
| GET    | `/projects`                           | any           | List my projects                  |
| POST   | `/projects`                           | global Admin  | Create project                    |
| GET    | `/projects/:id`                       | project member| Get project                       |
| PATCH  | `/projects/:id`                       | project Admin | Update name/description           |
| DELETE | `/projects/:id`                       | project owner | Delete project + all tasks        |
| POST   | `/projects/:id/members`               | project Admin | `{ email, role }` → add member    |
| DELETE | `/projects/:id/members/:userId`       | project Admin | Remove member                     |

### Tasks
| Method | Path                                  | Role            | Description                              |
| ------ | ------------------------------------- | --------------- | ---------------------------------------- |
| GET    | `/projects/:projectId/tasks`          | project member  | List tasks (filter `?status=&assignee=`) |
| POST   | `/projects/:projectId/tasks`          | project Admin   | Create task                              |
| GET    | `/tasks/:id`                          | project member  | Get task                                 |
| PATCH  | `/tasks/:id`                          | Admin or assignee | Update (Members: status only)          |
| DELETE | `/tasks/:id`                          | project Admin   | Delete task                              |
| GET    | `/tasks/mine`                         | any             | Tasks assigned to me                     |
| GET    | `/tasks/dashboard`                    | any             | Dashboard stats (overdue, by status)     |

---

## Data Model & Relationships

- **User** `(_id, name, email, password, role)` — global role
- **Project** `(_id, name, description, owner → User, members: [{ user → User, role }])`
- **Task** `(_id, title, description, project → Project, assignee → User?, createdBy → User, status, priority, dueDate)`

Cascading delete: removing a project deletes all its tasks.

---

## RBAC Matrix

| Action                          | Global Admin | Project Admin (per project) | Project Member (per project) |
| ------------------------------- | :----------: | :-------------------------: | :--------------------------: |
| Create project                  | ✅           | n/a                         | n/a                          |
| Add / remove project members    | —            | ✅                          | ❌                           |
| Edit project metadata           | —            | ✅                          | ❌                           |
| Delete project                  | —            | owner only                  | ❌                           |
| Create / edit / delete tasks    | —            | ✅                          | ❌                           |
| Update status of own task       | —            | ✅                          | ✅                           |
| View project & tasks            | —            | ✅                          | ✅                           |

(Global Admin only controls *creating* projects; per-project permissions take over after that.)

---

## Submission Checklist

- [x] Live URL — Railway domain
- [x] GitHub repo — public link
- [x] README — this file
- [ ] 2–5 min demo video — record after deploy (see script below)

### Demo video script (~3 min)
1. **Intro (15s):** "Team Task Manager — Node + Express + MongoDB + React on Railway."
2. **Signup → first user becomes Admin (30s):** show the live signup page; create the admin account.
3. **Create a project + add a Member (30s):** invite `bob@example.com` (created via a second signup).
4. **Create tasks, assign, set due dates (30s):** show high-priority and an overdue one.
5. **Switch to the Member account (45s):** open My Tasks → update status → confirm Member can't edit the task title (RBAC).
6. **Dashboard (15s):** show overdue count and status totals.
7. **Outro (15s):** show GitHub repo + live URL.

---

## License
MIT
