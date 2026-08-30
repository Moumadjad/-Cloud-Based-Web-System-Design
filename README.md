# StudyBridge

StudyBridge is a free peer-tutoring website. It connects students who need
help in a subject with other students who can teach that subject. It is
made for schools and communities where paid tutoring is too expensive.

## What technology does it use?

- **Frontend (what you see):** React 18 + Vite, React Router, plain CSS
- **Backend (the server):** Node.js + Express, with JWT login and Zod for checking data
- **Database:** PostgreSQL, using Prisma to talk to it
- **Hosting:** Render (Web Service + Static Site + a managed Postgres database), all set up in [render.yaml](render.yaml)

## Project folders

```
backend/    The Express API. Also has the Prisma schema, migrations, and a seed script.
frontend/   The React website (built with Vite).
render.yaml The Render Blueprint. It tells Render how to build and connect everything.
REPORT.md   The full written report for this project.
```

## Run it on your own computer

### Step 1: Start a database

You need Postgres running. The easiest way is Docker:

```bash
docker run -d --name studybridge-db -e POSTGRES_PASSWORD=password -e POSTGRES_DB=studybridge -p 5432:5432 postgres:16-alpine
```

### Step 2: Start the backend (the server)

```bash
cd backend
cp .env.example .env   # you can change DATABASE_URL or JWT_SECRET here if you need to
npm install
npx prisma migrate dev --name init
npm run seed             # this adds the list of subjects to the database
npm run dev               # the API now runs at http://localhost:4000
```

### Step 3: Start the frontend (the website)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev                # the website now runs at http://localhost:5173
```

## How to deploy it on Render

This project has a file called [render.yaml](render.yaml). It is a "Blueprint."
It tells Render how to build and connect all three parts of the app in one go.

1. Push this project to GitHub (if it is not there already).
2. Go to the Render dashboard. Click **New > Blueprint**. Point it at your repo.
   Render reads `render.yaml` and creates three things:
   - `studybridge-db` — a managed PostgreSQL database
   - `studybridge-backend` — a Node web service (it runs `prisma migrate deploy` every time it builds)
   - `studybridge-frontend` — a static site that serves the built React app
3. After the first deploy, check the real web addresses Render gave you.
   (They may be a little different from what you expect, if the names were
   already taken by someone else.) Then update:
   - `CORS_ORIGIN` on `studybridge-backend`, to the frontend's real address
   - `VITE_API_URL` on `studybridge-frontend`, to the backend's real address
   Then click "redeploy" on the frontend, so it rebuilds with the correct API address.
4. Open the frontend's web address. The app is now live.

`JWT_SECRET` is created for you automatically by Render. It is never saved in GitHub.

## What the API can do

| Method | Path                          | Login needed? | What it does                              |
|--------|-------------------------------|------|--------------------------------------------|
| POST   | /api/auth/register            | no   | Create a new account                       |
| POST   | /api/auth/login               | no   | Log in                                     |
| GET    | /api/auth/me                  | yes  | See your own account info                  |
| GET    | /api/subjects                 | no   | See the list of subjects                   |
| GET    | /api/tutors?subjectId=        | no   | See tutors, filtered by subject            |
| GET    | /api/tutors/mine              | yes  | See your own tutor profiles                |
| POST   | /api/tutors                   | yes  | Add or update a tutor profile              |
| DELETE | /api/tutors/:id               | yes  | Remove your own tutor profile              |
| POST   | /api/sessions                 | yes  | Ask a tutor for a session                  |
| GET    | /api/sessions/mine             | yes  | See your sessions (as student and as tutor)|
| PATCH  | /api/sessions/:id/status       | yes  | Accept, decline, finish, or cancel a session |
| POST   | /api/sessions/:id/review       | yes  | Rate a finished session                    |
| GET    | /api/stats                     | no   | See public numbers about the whole platform |
