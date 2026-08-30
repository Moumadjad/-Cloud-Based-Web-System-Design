# StudyBridge: A Cloud-Based Peer Tutoring Website for Students Who Need Free Help

**Author:** Moumadjad
**Course:** Cloud-Based Web System Design — Checkpoint Project
**Date:** August 30, 2026

---

## 1. Introduction

Getting help with schoolwork outside of class is one of the biggest reasons
some students do better than others. But this help is not shared fairly. It
depends on money, not on need.

Families with more money can pay $30 to $100 an hour for a private tutor.
Families without that money cannot pay for this, even if their child is
struggling with just one small topic — one chapter of algebra, one unit of
chemistry, one type of essay — and not with school in general. Because of
this, two students with the exact same problem can end up with very
different results, just because one family can pay and the other cannot.

This project designs, builds, and deploys **StudyBridge**. StudyBridge is a
cloud-based website that removes the cost problem from one-on-one school
help. It does this by connecting students who need help with **peer
tutors** — other students, from the same school or community, who already
understand the subject and are willing to teach it for free. StudyBridge is
not trying to replace paid, professional tutoring. It solves a much more
common problem: a student just needs a helpful classmate to explain
something, and right now there is no simple, trustworthy way to find one.

The rest of this report explains: the research behind the problem, the
system's design, the technology choices, how it was built, how it was
tested, and how it was deployed to Render, a public cloud platform. At the
end, it talks about growing the system bigger, keeping it safe, and future
plans.

## 2. The Problem, and the Research Behind It

### 2.1 Not everyone can get help

Many education studies agree on the same point: cheap, informal tutoring
really helps students learn. But getting *any* kind of tutoring — paid or
free — depends heavily on how much money a family has. Research groups like
the UK's Education Endowment Foundation, and many U.S. studies on
"high-dosage tutoring," show that tutoring can help students as much as, or
more than, many other school programs. But these programs cost a lot of
money to run at a large scale, because they usually pay trained adult
tutors.

At the same time, peer tutoring — students teaching other students — also
has strong research behind it. Teaching a topic helps the tutor understand
it even better (this is sometimes called the "protégé effect"). And
students often feel more comfortable asking a "silly" question to someone
their own age, instead of an adult teacher.

So the real gap StudyBridge is trying to fix is not a shortage of good peer
tutors. Most schools and communities already have students who are strong
in every subject. The real gap is that there is no simple system to *find*
these students, *book time* with them, and *build trust* by seeing their
track record. Right now, this kind of help is arranged through group chats,
notice boards, or word of mouth. This does not work well outside of one
small classroom, and it gives a struggling student no way to know if a
tutor is any good before spending time with them.

### 2.2 Why build a website, and why now

Three things make a simple, cloud-hosted website a good solution today, in
a way that may not have been true ten years ago:

1. **Everyone already has a browser.** Almost all students in school today
   already use a laptop or phone every day. A website needs no new device
   and no app store.
2. **Cloud hosting is cheap and reliable.** Services like Render, AWS, and
   Vercel now offer databases, secure connections, and easy updates for a
   very low price — sometimes free — so even one student developer can
   build something that used to need a whole IT team.
3. **Star ratings build trust between strangers.** The main trick that makes
   apps like Uber and Airbnb work is a simple rating system: book something,
   then rate it afterward. This same idea — book a session, then rate it —
   works just as well for peer tutoring, and it is the main trust system
   inside StudyBridge.

### 2.3 What this research means for the design

Based on all of this, four clear goals guided the design:

- **Free for everyone.** No payments, no subscriptions. This removes a whole
  category of hard problems (payment security rules, payment companies) and
  keeps the app usable for the families it is meant to help.
- **Fast and simple booking.** A student should go from "I need help in
  Biology" to a booked session in under a minute, with no long sign-up
  process.
- **Clear trust and accountability.** Every finished session can be rated,
  and every tutor's public profile shows their average rating. Trust builds
  up slowly and visibly, instead of depending on one single check at sign-up.
- **Cheap and simple to run.** The system should run well on the free or
  cheapest plan of a normal cloud provider, since the people who need it
  most — schools, community groups, student clubs — usually have no money
  for hosting.

## 3. System Architecture (How the Pieces Fit Together)

StudyBridge uses a normal "three-layer" design. This was chosen on purpose,
because it is simple, well-supported by tools, and fits perfectly with how
Render works: one static website, one API service, and one database, each
one scaled and paid for on its own.

```
                    ┌──────────────────────────┐
                    │        Browser            │
                    │  React website (built by Vite) │
                    └────────────┬───────────────┘
                                 │  HTTPS / JSON (fetch)
                                 ▼
                    ┌──────────────────────────┐
                    │   Render Static Site       │
                    │   studybridge-frontend     │
                    └────────────┬───────────────┘
                                 │  REST API calls
                                 ▼
                    ┌──────────────────────────┐
                    │   Render Web Service       │
                    │   studybridge-backend      │
                    │   Express + JWT + Zod      │
                    └────────────┬───────────────┘
                                 │  Prisma Client (SQL)
                                 ▼
                    ┌──────────────────────────┐
                    │  Render Managed PostgreSQL │
                    │      studybridge-db        │
                    └──────────────────────────┘
```

**The website layer (frontend).** This is a single-page website built with
React and Vite, saved as ready-made files. It has no secret keys, and it
never talks to the database directly. It only calls the backend's API and
shows the result on screen. Because it uses React Router, moving between
pages — Landing, Login/Register, Find-a-Tutor, Become-a-Tutor, Dashboard —
never needs a full page reload.

**The server layer (backend).** This is a Node.js/Express API. It holds all
the important rules: checking who is logged in, controlling how a session
can change status, and deciding who is allowed to leave a review. The
server does not save any "logged-in" state itself — instead, every request
carries a signed token (a JWT) that proves who the user is. This means more
copies of the server can run at the same time behind Render's load
balancer, with no extra setup needed.

**The data layer (database).** This is a managed PostgreSQL database, only
reached through Prisma from the backend. PostgreSQL was chosen instead of a
"schema-less" database because the data here is naturally connected: a
session always has exactly one student, one tutor, one subject, and maybe
one review. These connections are much safer when the database enforces
them itself, instead of trusting the application code to always get it
right.

**Rules that apply everywhere.** Cross-site requests (CORS) are only
allowed from the deployed website's own address. Every action that changes
data needs a valid login token, except registering and logging in. And
every piece of data sent by a user is checked against strict rules (using
Zod) before it can reach the database, so bad or broken input is stopped
early.

## 4. Technology Choices, and Why

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite | Starts fast and builds fast. Its component style fits naturally with things like tutor cards, session cards, and forms. Vite was picked over Create React App because CRA is no longer maintained, and Vite starts up almost instantly. |
| Routing | React Router v6 | The standard tool for moving between pages in React. It also powers the "protected route" system that locks the dashboard and "become a tutor" pages behind login. |
| Backend | Express | Small, simple, and more than enough for an API this size. Its plug-in style made it easy to add CORS, JSON reading, and a login-check step. |
| Database | PostgreSQL | Strong rules for connected data (foreign keys, unique values, fixed status lists) fit a booking system much better than a "store anything" database. Render also offers it as a fully managed service. |
| ORM (database tool) | Prisma | Lets the code talk to the database safely, with a clear schema file that also works as documentation, and a built-in tool (`prisma migrate`) that writes clean, readable database changes automatically. |
| Login system | JWT + bcrypt | Because the server saves no login state, it can be copied and run many times with no shared "memory" needed. Passwords are hashed with bcrypt (a strong, slow hashing method) and never stored as plain text. |
| Data checking | Zod | Checks every piece of data sent by a user, with clear error messages, on every route that accepts data. |
| Hosting | Render | Supports all three needed pieces (website, server, database) from one simple settings file, has a real free plan good for a student project, and sets up secure HTTPS automatically. |

One other option considered was MongoDB, a "document" database. This was
not chosen, because the app's main data — `SessionRequest`, `Review`,
`TutorProfile` — has strict connection rules (one tutor profile per subject
per user; only one review allowed per session) that a relational database
like Postgres enforces automatically. A document database would need extra
custom code to enforce the exact same rules.

## 5. Database Design

The schema (the file `backend/prisma/schema.prisma`) has five main models:

- **User** — id, name, email (must be unique), a hashed password, and an
  optional short bio.
- **Subject** — a fixed, ready-made list: Mathematics, Physics, Chemistry,
  Biology, English, Computer Science, History, and Economics.
- **TutorProfile** — connects a `User` to a `Subject` they can teach, with a
  short description of their experience. A rule says one user can only have
  one tutor profile per subject, so it can be safely created or updated
  without making duplicates.
- **SessionRequest** — the main booking record: a student, a tutor, a
  subject, a proposed time, an optional message, and a status
  (`PENDING → ACCEPTED/DECLINED/CANCELLED`, then `ACCEPTED → COMPLETED/CANCELLED`).
  This status flow is enforced by the backend with a strict list of allowed
  changes, so a session that was already declined can never later be
  accepted by mistake.
- **Review** — connects to exactly one finished `SessionRequest`, with a
  1-to-5 star rating and an optional comment. Only the student can create
  it, and only after the session is `COMPLETED`. This keeps the review
  system fair and hard to cheat.

A tutor's average rating is calculated live, each time it is needed, by
looking at all their reviews — it is not saved as a stored number that
could go out of date. This keeps the code that saves new data simple, and
avoids a common bug where a saved average slowly becomes wrong compared to
the real reviews. This is a reasonable trade-off at the size this system is
built for.

## 6. Building the Application

The project is split into two separate parts, kept in one repository, each
one able to be deployed on its own:

- `backend/` — the Express API. It is organized by feature: `auth.js`,
  `subjects.js`, `tutors.js`, `sessions.js`, `stats.js`. It uses one shared
  Prisma database connection, a login-check tool (`middleware/auth.js`) that
  reads the token and figures out who is asking, and a small script that
  fills the subject list the first time the app is deployed.
- `frontend/` — the React website. It has one small file, `api.js`, that
  handles every network call and error in one place, an `AuthContext` that
  saves the login token in the browser and remembers the logged-in user
  when the page is refreshed, and one page component for each screen
  (Landing, Login, Register, FindTutors, BecomeTutor, Dashboard).

The most important rules were placed in the backend, not just trusted to
the website's own code: a user cannot book a session with themselves,
cannot accept or decline someone else's session unless they are the tutor
on it, cannot move a finished session backward into an earlier status, and
cannot leave more than one review per session. Because the website and the
server only ever talk over normal HTTPS/JSON requests, these rules apply no
matter what app calls the API — which will matter later if a mobile app is
ever added.

## 7. Keeping It Safe (Security)

Safety was considered at every layer of the app:

- **Passwords.** Every password is hashed with bcrypt before being saved.
  The real password is never stored anywhere, and never appears in any logs.
- **Login tokens.** Each JWT is signed with a secret key that only the
  server knows. Render creates this secret automatically and it is never
  saved in the code repository. Tokens stop working after 7 days.
- **Permission checks.** Every action that changes data checks that the
  logged-in user is actually allowed to do it — for example, only the tutor
  on a session can accept or decline it, and only the student can leave a
  review. This stops one user from changing another user's data.
- **Data checking.** Every request is checked with Zod, with strict rules on
  length and type, before it ever reaches the database. Because Prisma
  always builds safe database queries, normal use of the API cannot cause
  SQL injection attacks.
- **Secure connections.** Render provides HTTPS for both the website and the
  server, so all traffic in the live app is encrypted.
- **CORS rules.** The API only accepts requests from the deployed website's
  own address, set through the `CORS_ORIGIN` setting — not from just any
  website.
- **Secret files.** `.env` files, which hold passwords and keys, are never
  saved to GitHub (this is set up in `.gitignore`). In the live version, all
  secrets are added through Render's own settings instead.

## 8. Testing

Before deploying, the whole system was tested against a real PostgreSQL
database — run locally with Docker — instead of a fake, pretend database.
This was done on purpose, to check the real database rules and the real SQL
that Prisma creates:

1. Two accounts were created: one tutor, one student.
2. The tutor added a tutor profile for one of the ready-made subjects.
3. The student successfully booked a session. When the student then tried to
   accept their own session (a job that should belong only to the tutor),
   the API correctly returned an error (`403 Forbidden`), proving the
   permission check works.
4. The tutor accepted the request, then marked the session `COMPLETED`.
5. The student left a review. The tutor's public profile immediately showed
   the new star rating and review count.
6. The public statistics page (`/api/stats`) correctly showed the new
   numbers for users, tutor profiles, and completed sessions.

On top of this, every backend file was checked with Node's built-in code
checker, and the frontend was built using `vite build` to catch any errors
before deploying. This gave a fast, cheap first check, in addition to the
full test described above.

## 9. Deploying to the Cloud

StudyBridge is deployed on **Render**, using one settings file called
`render.yaml`, saved in the code repository. This one file sets up three
things at once:

- `studybridge-db` — a managed PostgreSQL 16 database.
- `studybridge-backend` — a Node web service. Every time it builds, it runs
  `npx prisma migrate deploy`, which automatically applies any new database
  changes, and then starts the server with `npm start`.
- `studybridge-frontend` — a static website, built with `npm run build` and
  served from the `frontend/dist` folder. It has a rule that sends every
  page request back to `index.html`, so refreshing a page like `/dashboard`
  still works correctly.

Render was chosen over AWS, GCP, or Azure specifically because it can set
up a database, a server, and a static website — all with HTTPS — from one
simple file, with almost no manual clicking. This fits a small, one-person
project, while still using real, production-grade cloud infrastructure
underneath. The `DATABASE_URL` and `JWT_SECRET` settings are connected
automatically between the database and the server, and both public parts of
the app get a secure address (a `*.onrender.com` domain with HTTPS) with no
extra setup.

## 10. Growing Bigger, and What Comes Next

Because the backend saves no login state itself, it is easy to scale up:
Render can run several copies of `studybridge-backend` behind its load
balancer, with no code changes needed, because no request depends on
information saved from an earlier request. The database is more likely to
become a bottleneck as the app grows, but the schema already has indexes on
the exact connections and unique values the app's queries rely on (like
filtering tutors by subject, or looking up a user's sessions).

Some features were left out of this first version, on purpose, to keep the
project small enough to actually finish and ship:

- Email alerts when a session's status changes.
- Searching for tutors by free time, not just subject.
- An admin page to review reports about bad users.
- Simple tutor suggestions, based on a student's past subjects.

None of these need a change to the overall design. They would only need new
routes, and at most one or two new database tables.

## 11. Conclusion

StudyBridge shows that a small, well-planned website — not a big team of
developers — can help fix a real fairness problem in access to school help.
By using a normal, well-understood three-layer design together with a
managed cloud platform, the system was designed, built, fully tested
against a real database, and deployed to a public web address, all within
one project checkpoint. At the same time, it still follows the login,
permission, and data-safety rules that a real production booking system
needs. The result is a small but complete example of turning a real-world
research problem into working, cloud-based software.

## References

- Education Endowment Foundation. *Teaching Assistant Interventions and
  One-to-One Tuition.* EEF Toolkit.
- Fuchs, D., & Fuchs, L. S. (1998). *Peer-Assisted Learning Strategies:
  Making Classrooms More Responsive to Diversity.* American Educational
  Research Journal.
- Topping, K. J. (2005). *Trends in Peer Learning.* Educational Psychology,
  25(6), 631–645.
- Prisma Data Platform Documentation. https://www.prisma.io/docs
- Render Documentation — Blueprints (Infrastructure as Code).
  https://render.com/docs/blueprint-spec
