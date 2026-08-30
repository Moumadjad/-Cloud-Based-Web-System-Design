# StudyBridge — 10-Minute Presentation Script

Record this as a screen-share walkthrough: face-cam optional, but narrate over
the live app (deployed Render URL) and occasionally cut to the code/architecture
diagram in REPORT.md. Target ~10 minutes; timings below are guides, not hard cuts.

---

## 1. The problem (1.5 min)

> "Academic support outside class is one of the strongest predictors of how
> well a student does — but it's distributed by income, not by need. Families
> who can pay $50 an hour for a tutor get it; families who can't, don't, even
> though their kid might just need twenty minutes of help with one topic from
> someone who already gets it.
>
> Peer tutoring — students teaching students — has strong research support:
> it helps the tutor as much as the learner, and it costs nothing. The problem
> isn't a shortage of capable peer tutors in most schools — it's that there's
> no organized way to find them, book time with them, or know if they're any
> good before you commit an afternoon.
>
> That's the gap StudyBridge fills."

## 2. What StudyBridge does (1.5 min)

Show the **live Render URL**, landing page.

> "StudyBridge is a free peer-tutoring marketplace. A student browses tutors
> by subject, books a session with a proposed time, the tutor accepts or
> declines from their dashboard, and once the session happens, the student
> rates it — so trust builds up over time the same way it does on Airbnb or
> Uber, just for tutoring."

Point out the stats strip and "How it works" steps on the landing page.

## 3. Live demo — the golden path (4 min)

Walk through, live, on the deployed app:

1. **Register two accounts** in two browser tabs/windows (or incognito) —
   one as "the tutor," one as "the student."
2. **Tutor:** go to *Become a Tutor*, add a subject with a short description.
   Point out this immediately becomes discoverable.
3. **Student:** go to *Find a Tutor*, filter by that subject, show the tutor
   card (no rating yet — "no reviews yet"). Click **Request a Session**, fill
   in a proposed time and message, submit.
4. **Tutor:** open *Dashboard → My Tutoring*, show the pending request,
   click **Accept**.
5. **Tutor:** mark it **Completed** (simulating the session having happened).
6. **Student:** back on *Dashboard → My Learning*, the session now shows
   Completed with a review form — submit a 5-star rating and a comment.
7. **Anyone:** go back to *Find a Tutor* and show the tutor's card now
   displaying the star rating and review count.

> "That loop — request, accept, complete, rate — is the entire trust engine
> of the platform, and it all just happened against a live Postgres database
> running in the cloud, not a local demo."

## 4. Architecture (1.5 min)

Switch to the architecture diagram in REPORT.md (Section 3).

> "It's a standard three-tier setup, deployed as three separate Render
> resources from one `render.yaml` blueprint: a React single-page app served
> as a static site, a stateless Express API doing all the authentication and
> business-rule enforcement, and a managed Postgres database behind it.
>
> Stateless means no server-side sessions — identity travels in a signed JWT
> on every request — so the API can be scaled to multiple instances with zero
> extra configuration if traffic grows.
>
> On the data side, I used Prisma over Postgres specifically because the
> domain is relational: one session has exactly one student, one tutor, one
> subject, and at most one review — and I wanted the database itself
> enforcing those constraints, not application code."

## 5. Security & correctness (1 min)

> "A few things worth calling out: passwords are hashed with bcrypt, never
> stored in plain text. Every route checks that the calling user is actually
> allowed to do what they're asking — for example, if I try to accept my own
> session request as the student instead of the tutor, the API returns a 403,
> not a silent success. And every request body is validated with Zod before
> it touches the database.
>
> I also smoke-tested the entire session lifecycle — register, book, accept,
> complete, review — against a real, disposable Postgres container before
> ever deploying, specifically to catch constraint violations that a mocked
> database would hide."

## 6. Deployment (0.75 min)

Show the Render dashboard: three resources (`studybridge-backend`,
`studybridge-frontend`, `studybridge-db`), and the `render.yaml` file.

> "The whole deployment is one Blueprint file committed to the repo — push to
> GitHub, connect it in Render, and it provisions the database, the API
> service, and the static frontend together, wires the database URL and a
> generated JWT secret into the backend automatically, and gives both
> services HTTPS out of the box."

## 7. Wrap-up (0.5–1 min)

> "StudyBridge shows that a fairly small, well-scoped application can address
> a real access-to-education problem, end to end — designed, built, tested
> against a real database, and deployed to a public URL. The next steps would
> be email notifications on status changes and availability-based search, but
> the core booking-and-reputation loop is fully working today at [your Render
> URL]."

---

**Checklist before recording:**
- [ ] App deployed and reachable at the public Render URL
- [ ] Two test accounts NOT already used for the smoke test (so ratings/history look fresh)
- [ ] REPORT.md open in a second tab for the architecture diagram
- [ ] Render dashboard open, logged in, showing all three resources "Live"
