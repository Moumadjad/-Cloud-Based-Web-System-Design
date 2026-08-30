# StudyBridge — 10-Minute Presentation Script

Record this as a screen share. Talk over the live app (your real Render
address). Sometimes switch to the diagram in REPORT.md. Try to keep it
close to 10 minutes. The times below are just a guide.

---

## 1. The problem (1.5 min)

> "Help with schoolwork makes a big difference in how well a student does.
> But not every family can pay for it. Some families can pay $50 an hour for
> a tutor. Some families cannot pay that at all — even if their child just
> needs 20 minutes of help with one topic.
>
> Peer tutoring means students teaching other students. Studies show this
> works well. It helps the tutor too, because teaching something makes you
> understand it better. And it costs nothing.
>
> The problem is not a lack of students who could tutor. Most schools already
> have students who are good at every subject. The problem is that there is
> no easy way to find them, book time with them, or know if they are good
> before you spend an afternoon with them.
>
> That is the gap StudyBridge fills."

## 2. What StudyBridge does (1.5 min)

Show the **live Render address**, the landing page.

> "StudyBridge is a free website for peer tutoring. A student looks for a
> tutor by subject, books a session with a time they suggest, and the tutor
> accepts or says no from their dashboard. After the session happens, the
> student rates it. This builds trust over time — the same way Airbnb or
> Uber works, but for tutoring."

Point at the numbers on the landing page and the "How it works" steps.

## 3. Live demo — the full journey (4 min)

Do this live, on the real deployed app:

1. **Make two accounts**, in two browser tabs (or one normal, one private
   window) — one for "the tutor," one for "the student."
2. **Tutor:** go to *Become a Tutor*. Add a subject with a short description.
   Say that this makes the tutor easy to find right away.
3. **Student:** go to *Find a Tutor*. Filter by that subject. Show the tutor's
   card (it says "no reviews yet"). Click **Request a Session**. Type in a
   time and a short message. Send it.
4. **Tutor:** open *Dashboard → My Tutoring*. Show the new request. Click
   **Accept**.
5. **Tutor:** click **Mark Completed** (pretend the session already happened).
6. **Student:** go back to *Dashboard → My Learning*. The session now shows
   "Completed" and has a review box. Give it 5 stars and a short comment.
7. **Anyone:** go back to *Find a Tutor*. Show that the tutor's card now has
   a star rating and a review count.

> "That loop — ask, accept, finish, rate — is the whole trust system of the
> app. And all of that just happened on a real database, in the cloud, not
> on my own computer."

## 4. How it is built (1.5 min)

Switch to the diagram in REPORT.md (Section 3).

> "It is a normal three-layer setup. It is deployed as three separate pieces
> on Render, all built from one file called `render.yaml`: a React website
> served as static files, an Express API that does all the login checks and
> rules, and a managed Postgres database behind it.
>
> The API does not save any login state on its own. Instead, each request
> carries a signed token that proves who you are. This means the API can run
> on more than one server at the same time, with no extra setup, if traffic
> grows.
>
> On the data side, I used Prisma with Postgres because the data has clear
> relationships. One session has exactly one student, one tutor, one
> subject, and at most one review. I wanted the database itself to enforce
> those rules, not just my own code."

## 5. Security and correctness (1 min)

> "A few important details: passwords are hashed with bcrypt. They are never
> saved as plain text. Every action checks that the person making the
> request is actually allowed to do it. For example, if a student tries to
> accept their own session request — a job that should only belong to the
> tutor — the app says no, with a clear error, not a silent mistake. And
> every piece of data sent to the server is checked before it touches the
> database.
>
> Before deploying, I tested the full session flow — register, book, accept,
> finish, review — against a real, temporary Postgres database. I did this
> on purpose, so I could catch real database errors that a fake, pretend
> database would hide."

## 6. Deployment (0.75 min)

Show the Render dashboard: the three pieces (`studybridge-backend`,
`studybridge-frontend`, `studybridge-db`), and the `render.yaml` file.

> "The whole deployment is one file, saved in the code repository. I push it
> to GitHub, connect it in Render, and Render builds the database, the API,
> and the website together. It also connects the database address and a
> secret login key to the backend automatically, and gives both parts of the
> app secure HTTPS with no extra setup."

## 7. Wrap-up (0.5–1 min)

> "StudyBridge shows that a small, focused app can solve a real problem in
> access to education. I designed it, built it, tested it against a real
> database, and deployed it to a public address — all within one project.
> Next steps would be email alerts when a session status changes, and a way
> to search tutors by free time. But the core booking-and-rating system
> already works today, at [your Render address]."

---

**Checklist before recording:**
- [ ] The app is deployed and works at the public Render address
- [ ] Two test accounts that were NOT used before (so the history looks fresh)
- [ ] REPORT.md open in another tab, for the diagram
- [ ] Render dashboard open, logged in, all three pieces showing "Live"
