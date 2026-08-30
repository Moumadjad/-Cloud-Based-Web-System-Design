# StudyBridge: A Cloud-Native Peer Tutoring Platform for Under-Resourced Students

**Author:** Moumadjad
**Course:** Cloud-Based Web System Design — Checkpoint Project
**Date:** August 30, 2026

---

## 1. Introduction

Academic support outside the classroom is one of the strongest predictors of
student achievement, yet it is distributed extremely unevenly. Families with
disposable income can pay $30–$100 an hour for private tutoring; families
without it cannot, even though their children are just as likely to be
struggling with a specific topic — a chapter of algebra, a unit of organic
chemistry, an essay structure — rather than with school in general. The
result is a well-documented "opportunity gap" in which the same learning
obstacle produces very different outcomes depending on a family's ability to
pay for outside help.

This project designs, builds, and deploys **StudyBridge**, a cloud-based web
application that removes the price barrier from one-on-one academic support
by matching students directly with *peer tutors* — other students, in the
same school or community, who have already mastered the subject in question
and are willing to teach it for free or for a nominal, informally-arranged
exchange. StudyBridge does not try to replace professional tutoring; it
targets the much larger set of everyday situations where a student simply
needs a knowledgeable peer to explain a concept, and where no such
marketplace currently exists in an organized, trustworthy form.

The remainder of this report presents the research basis for the problem,
the system's architecture, the technology decisions behind it, the
implementation itself, the testing performed, and the deployment to Render,
a public cloud platform. It closes with a discussion of scalability, security,
and directions for future work.

## 2. Problem Statement and Research Justification

### 2.1 The access gap in academic support

Multiple strands of education research converge on the same finding: informal,
low-cost tutoring interventions produce measurable gains, but access to any
form of tutoring — formal or informal — correlates strongly with household
income. The UK's Education Endowment Foundation and numerous U.S. studies on
"high-dosage tutoring" report effect sizes on learning outcomes that rival or
exceed many other classroom interventions, yet these programs are expensive
to run at scale because they typically use paid, trained tutors. Meanwhile,
peer tutoring — students teaching students — has a separate and equally
strong evidence base: peer tutors reinforce their own understanding by
teaching (the "protégé effect"), and peer learners often report being more
comfortable asking "basic" questions to someone their own age than to an
adult instructor.

The gap StudyBridge addresses is not a lack of willing peer tutors — most
schools and communities already have capable students in every subject — but
a lack of *infrastructure* to discover them, schedule sessions, and build
trust through a visible track record. Today this coordination happens
informally through group chats, physical bulletin boards, or word of mouth,
which does not scale beyond a single classroom and gives a struggling student
no way to evaluate a prospective tutor before committing time.

### 2.2 Why a software platform, and why now

Three trends make a lightweight, cloud-hosted marketplace a practical
solution in a way it might not have been a decade ago:

1. **Ubiquitous browser access.** Nearly all students in secondary and
   tertiary education already have daily access to a laptop or smartphone
   browser, so a web application requires no new hardware and no app-store
   distribution friction.
2. **Mature, low-cost cloud infrastructure.** Platforms such as Render, AWS,
   and Vercel now offer managed databases, TLS termination, and zero-downtime
   deploys at a price point (including free tiers) that puts a production-
   grade deployment within reach of a single developer or a small school
   club, rather than requiring dedicated IT staff.
3. **Reputation systems as a trust substitute.** The core innovation that
   makes peer marketplaces (Uber, Airbnb, and, in education, platforms like
   Preply) viable is a lightweight rating system that lets strangers extend
   provisional trust to each other. The same pattern — book a session, then
   rate it — transfers directly to peer tutoring and is the central UX
   mechanism in StudyBridge.

### 2.3 Design goals derived from the research

Based on the above, the system was designed around four explicit goals:

- **Zero cost to the end user.** No payment processing, no subscription tier.
  This removes an entire category of complexity (PCI compliance, payment
  gateways) while keeping the product usable by the population it targets.
- **Low friction matching.** A student should be able to go from "I need help
  with Biology" to a booked session in under a minute, without a lengthy
  onboarding flow.
- **Visible accountability.** Every completed session can be rated, and every
  tutor's public profile shows their aggregate rating, so trust accumulates
  over time instead of depending on a one-time verification step.
- **Small operational footprint.** The system should run comfortably on the
  free or lowest paid tier of a mainstream cloud provider, since the target
  users (schools, community groups, student organizations) typically have no
  hosting budget.

## 3. System Architecture

StudyBridge follows a conventional three-tier architecture, chosen
deliberately for its simplicity, its wide tooling support, and its clean fit
with Render's deployment model (a static frontend, a stateless API service,
and a managed database, each scaled and billed independently).

```
                    ┌──────────────────────────┐
                    │        Browser            │
                    │  React SPA (Vite build)   │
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

**Frontend tier.** A single-page application built with React and Vite,
served as pre-built static assets. It holds no secrets and performs no
database access directly; it only calls the backend's JSON REST API and
renders the result. Client-side routing (React Router) provides the
Landing, Login/Register, Find-a-Tutor, Become-a-Tutor, and Dashboard views
without full-page reloads.

**Backend tier.** A stateless Node.js/Express API that owns all business
rules: authentication, session-status transitions, and review eligibility.
Statelessness (no server-side session storage; identity is carried entirely
in a signed JWT on each request) means the API service can be horizontally
scaled to multiple instances behind Render's load balancer without any
sticky-session configuration.

**Data tier.** A managed PostgreSQL instance, accessed exclusively through
Prisma ORM from the backend. Postgres was chosen over a document store
because the domain is inherently relational — sessions reference exactly one
student, one tutor, one subject, and optionally one review, and those
foreign-key relationships are best enforced by the database itself rather
than by application code.

**Cross-cutting concerns.** CORS is restricted to the deployed frontend's
origin; all mutating endpoints require a valid bearer JWT except registration
and login; and every request body is validated against a Zod schema before
it reaches business logic, rejecting malformed input at the boundary rather
than deep inside a route handler.

## 4. Technology Choices and Justification

| Layer | Choice | Why |
|---|---|---|
| Frontend framework | React 18 + Vite | Fast dev server and build times, huge ecosystem, and a component model that maps naturally onto the app's distinct views (tutor cards, session cards, forms). Vite was chosen over Create React App because CRA is deprecated and Vite's esbuild-based dev server starts in milliseconds. |
| Routing | React Router v6 | De facto standard for client-side routing in React; supports the protected-route pattern used to gate the dashboard and "become a tutor" pages behind authentication. |
| Backend framework | Express | Minimal, unopinionated, and more than sufficient for a REST API of this size; its middleware model made adding CORS, JSON parsing, and a custom auth guard straightforward. |
| Database | PostgreSQL | Strong relational guarantees (foreign keys, unique constraints, enums) fit a booking/marketplace domain much better than a schemaless store, and Render offers it as a first-class managed service. |
| ORM | Prisma | Type-safe query building, a declarative schema file that doubles as documentation, and a built-in migration tool (`prisma migrate`) that generates reviewable SQL migrations rather than requiring hand-written DDL. |
| Auth | JSON Web Tokens (JWT) + bcrypt | Stateless auth keeps the API horizontally scalable with zero shared session store. Passwords are hashed with bcrypt (cost factor 10) and never stored or logged in plaintext. |
| Validation | Zod | Schema-based request validation with clear, safe error messages, applied consistently across every route that accepts a body. |
| Deployment target | Render | Supports all three required pieces (static site, web service, managed Postgres) from a single declarative `render.yaml` Blueprint, has a genuine free tier suitable for a student project, and provisions TLS certificates automatically. |

An alternative considered was a MongoDB/Mongoose stack, which was rejected
because the domain's core entities (`SessionRequest`, `Review`, `TutorProfile`)
are linked by strict one-to-one and one-to-many relationships with
uniqueness constraints (e.g., one tutor profile per user per subject; at most
one review per session) that a relational schema enforces natively and a
document database would otherwise have to re-implement in application code.

## 5. Database Design

The schema (defined in `backend/prisma/schema.prisma`) has five models:

- **User** — id, name, email (unique), password hash, optional bio.
- **Subject** — a fixed, seeded list of academic subjects (Mathematics,
  Physics, Chemistry, Biology, English, Computer Science, History,
  Economics).
- **TutorProfile** — links a `User` to a `Subject` they can teach, with a
  short free-text description of their experience. A composite unique
  constraint on `(userId, subjectId)` prevents duplicate profiles for the
  same subject and lets a profile be safely "upserted."
- **SessionRequest** — the central booking entity: a student, a tutor, a
  subject, a proposed time, an optional message, and a `status` enum
  (`PENDING → ACCEPTED/DECLINED/CANCELLED`, `ACCEPTED → COMPLETED/CANCELLED`).
  The status machine is enforced in the API layer via an explicit transition
  table, so an already-declined session can never be "accepted" after the
  fact.
- **Review** — a one-to-one extension of a completed `SessionRequest`
  (enforced with a unique foreign key), holding a 1–5 star rating and an
  optional comment. Restricting one review per session, creatable only by
  the student and only after `COMPLETED` status, keeps the reputation system
  resistant to trivial gaming.

Aggregate tutor ratings are computed on read (averaged across a tutor's
reviews at query time) rather than stored as a denormalized column, which
keeps the write path simple and avoids a class of bugs where a cached
average silently drifts from the underlying review rows — an acceptable
trade-off at the scale this system targets.

## 6. Implementation

The implementation is organized as two independently deployable packages in
one repository:

- `backend/` — the Express API, with routes split by resource
  (`auth.js`, `subjects.js`, `tutors.js`, `sessions.js`, `stats.js`), a single
  Prisma client instance shared across requests, JWT middleware
  (`middleware/auth.js`) that attaches `req.userId`, and a seed script that
  populates the subject list on first deploy.
- `frontend/` — the React SPA, with a small `api.js` module centralizing all
  `fetch` calls and error handling, an `AuthContext` that persists the JWT in
  `localStorage` and re-hydrates the current user on page load, and one page
  component per view (Landing, Login, Register, FindTutors, BecomeTutor,
  Dashboard).

Business rules that matter most for correctness were pushed into the
backend rather than trusted to the client: a user cannot book a session with
themselves, cannot accept/decline someone else's session as a non-tutor
participant, cannot transition a session out of a terminal status, and
cannot leave more than one review per session. Because the frontend and
backend are separate deployables communicating only over HTTPS/JSON, these
rules apply equally regardless of which client calls the API, which matters
for a v1 web app that may later be joined by a mobile client.

## 7. Security Considerations

Security was addressed at each layer:

- **Password storage.** Passwords are hashed with bcrypt before being
  persisted; the raw password never touches the database or application
  logs.
- **Authentication.** JWTs are signed with a server-side secret
  (`JWT_SECRET`), generated automatically by Render at deploy time and never
  committed to source control; tokens expire after 7 days.
- **Authorization.** Every route that mutates data checks that the
  authenticated user is actually a participant in the resource being
  modified (e.g., only the tutor on a session can accept or decline it; only
  the student can leave a review), preventing horizontal privilege
  escalation between accounts.
- **Input validation.** All request bodies are parsed through Zod schemas
  with explicit length and type bounds before reaching a Prisma call,
  mitigating malformed-input and basic injection-style attacks; because
  Prisma parameterizes all queries, SQL injection is not reachable through
  normal API usage.
- **Transport security.** Render terminates TLS for both the static site and
  the web service, so all traffic between the browser, the frontend, and the
  backend is encrypted in production.
- **CORS.** The API restricts cross-origin requests to the deployed
  frontend's origin via the `CORS_ORIGIN` environment variable, rather than
  allowing all origins.
- **Secrets management.** `.env` files are excluded from version control via
  `.gitignore`; in production, all secrets are injected as Render
  environment variables rather than committed to the repository.

## 8. Testing and Quality Assurance

Before deployment, the system was verified with an end-to-end smoke test
against a real, ephemeral PostgreSQL instance (run locally in Docker) rather
than mocks, to validate the actual SQL generated by Prisma migrations and
the actual constraint behavior of Postgres:

1. Two accounts were registered (a tutor and a student).
2. The tutor created a tutor profile for a seeded subject.
3. The student successfully booked a session; a request from the student to
   accept their own session correctly returned `403 Forbidden`, confirming
   the authorization guard.
4. The tutor accepted, then marked the session `COMPLETED`.
5. The student submitted a review; the tutor's public listing immediately
   reflected the updated average rating and review count.
6. Public aggregate statistics (`/api/stats`) correctly reported the new
   user, tutor-profile, and completed-session counts.

In addition, every backend source file was syntax-checked with Node's
built-in parser, and the frontend was built with `vite build` to catch
compile-time errors before the deployment step, giving a fast, cheap first
line of defense in addition to the behavioral smoke test above.

## 9. Cloud Deployment

The system is deployed to **Render** using a single `render.yaml` Blueprint
committed to the repository, which provisions three resources in one
operation:

- `studybridge-db` — a managed PostgreSQL 16 instance.
- `studybridge-backend` — a Node web service whose build step runs
  `npx prisma migrate deploy`, applying any pending schema migrations
  automatically on every deploy, followed by `npm start`.
- `studybridge-frontend` — a static site built with `npm run build` and
  served from `frontend/dist`, with a catch-all rewrite rule so client-side
  routes (e.g., `/dashboard`) resolve correctly on a hard refresh.

Render was chosen over AWS/GCP/Azure for this project specifically because
it collapses "provision a database," "deploy a container/process," and
"host static assets with TLS and a CDN" into one declarative file with no
manual console clicking, which matches the scale and operational budget of a
single-developer project while still using genuinely production-grade
managed infrastructure underneath. The `DATABASE_URL` and `JWT_SECRET`
environment variables are wired automatically between the database and the
backend service, and both public-facing services receive TLS certificates
and a `*.onrender.com` domain without additional configuration.

## 10. Scalability and Future Work

The stateless design of the backend means the immediate scaling path is
horizontal: Render (like any container platform) can run multiple instances
of `studybridge-backend` behind its load balancer with no code changes,
since no request depends on in-memory state from a previous request. The
database is the more likely bottleneck at scale, and the schema is already
indexed on the foreign keys and unique constraints that the query patterns
rely on (subject filtering, per-user session lookups).

Planned extensions, deliberately left out of this checkpoint to keep the
initial scope shippable, include: email notifications when a session request
changes status; a search/filter by availability window in addition to
subject; an admin moderation view for reported users; and a lightweight
recommendation of tutors based on a student's subject history. None of these
require a change to the underlying architecture — they are additive routes
and, at most, one or two new tables.

## 11. Conclusion

StudyBridge demonstrates that a focused, well-scoped web application — not a
large engineering team — can address a genuine equity gap in access to
academic support. By combining a conventional, well-understood three-tier
architecture with a managed cloud platform, the system was designed,
implemented, tested end-to-end against a real database, and deployed to a
public URL within the scope of a single project checkpoint, while still
enforcing the authentication, authorization, and data-integrity rules a
production booking system requires. The result is a small but complete
example of translating a real-world research problem into a deployed,
cloud-native piece of software.

## References

- Education Endowment Foundation. *Teaching Assistant Interventions and
  One-to-One Tuition*. EEF Toolkit.
- Fuchs, D., & Fuchs, L. S. (1998). *Peer-Assisted Learning Strategies:
  Making Classrooms More Responsive to Diversity.* American Educational
  Research Journal.
- Topping, K. J. (2005). *Trends in Peer Learning.* Educational Psychology,
  25(6), 631–645.
- Prisma Data Platform Documentation. https://www.prisma.io/docs
- Render Documentation — Blueprints (Infrastructure as Code).
  https://render.com/docs/blueprint-spec
