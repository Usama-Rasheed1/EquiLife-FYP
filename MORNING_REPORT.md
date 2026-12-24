# Morning report

All six phases are done, and every Critical and High issue in [AUDIT.md](AUDIT.md) is fixed. Everything is on the branch `claude-overnight`. Nothing was pushed, merged or deployed, and your real database was not touched.

**Before you start the new server on your real data, do steps 1 to 5 under "What you must do".**

## Look at it first

This needs no settings and uses a throwaway database. Open two terminals:

```
cd backend
npm install
npm run dev:demo
```
```
cd frontend
npm install
npm run dev
```

Your own server was still running on port 5001 last night. Stop it first, because the demo uses the same port. It also still runs the old code and packages until you restart it. The frontend must point to `http://localhost:5001`: check `VITE_BACKEND_BASE_URL` in `frontend/.env`, which I did not open.

Sign in with the password `demo-pass-1` as `demo@example.test` (five weeks of data), `new@example.test` (empty), `admin@example.test` or `super@example.test`. Email codes appear in the backend terminal.

## What changed

**Security**
- Every private route and chat event now checks who you are and what you may do. People can only reach their own data.
- Codes are stored hashed, work once, expire after 5 minutes and lock after 5 wrong tries.
- Changing a password signs out every other device.
- All packages with known vulnerabilities were updated: from 45 to 0. Mongoose, nodemailer and node-cron moved to a new major version.
- Input is checked everywhere, and sign-in, codes, messages and reports have limits.
- Admins no longer receive health data. Fixed admin passwords are gone from the code.

**Correctness**
- Check-in scores, weekly trends, goals, challenge points, exercise and meal totals were wrong in several cases. The details are in [AUDIT.md](AUDIT.md).
- An answer about self-harm in the PHQ-9 now shows a support message.
- A weight goal cannot aim below a healthy weight.
- The seed and maintenance scripts work again. Several could not start, some because of the Mongoose update. `seedUserFiveWeeks.js` and `seedFullFiveWeeksForUser.js` now need `SEED_USER_EMAIL` or `SEED_USER_ID`.

**Database**
- Eight migrations, each with a rollback, plus indexes for the slow queries. They ran only on test data. See [DATABASE.md](DATABASE.md).

**Interface**
- Every screen was rebuilt on one design system, taken from your logo. See [DESIGN.md](DESIGN.md).
- It works on phones and with a keyboard, and has loading, empty and error states.
- Claims that nothing in the project supports, such as "3,000+ users" and "24x7 emergency", were removed. Put back any that are true.

The API is described in [API.md](API.md). The choices I made for you are in [DECISIONS.md](DECISIONS.md).

## Test results

| Check | Before | Now |
|---|---|---|
| Backend tests | None | 76 of 76 pass |
| Frontend tests | None | 8 of 8 pass |
| Known vulnerabilities | 18 backend, 27 frontend | 0 and 0 |
| Backend lint | None | No problems |
| Frontend lint | 74 problems | No problems. Unused old files are left out |
| Frontend build | Passes, 1,203 kB of JavaScript | Passes, 302 kB main file, the rest loads when needed |

I also used the app in Chrome at phone and desktop width: signup, code, password reset, a full check-in, food, exercise, live chat, reporting and the admin pages. Overflow, text contrast, missing names and console errors were checked on every screen.

Not tested: real email, the real AI service, the real prediction service, Firefox and Safari, and your real data.

## What you must do

1. **Restore `backend/.env`.** Compare it with `backend/.env.example`. New settings: `CLIENT_ORIGIN` (the address of your website; without it no website can use the API in production) and `TRUST_PROXY` (usually `1` when hosted).
2. **Stop the old server.**
3. **Back up the database** with `mongodump`.
4. **Migrate**, in `backend`: `npm run migrate` shows what would run, and `npm run migrate -- up --yes` applies it.
5. **Replace old admin passwords.** `admin123` and `superadmin123` were in the code, so treat them as known. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then run `npm run seed:admin`.
6. **Run `npm install`** in `backend` and `frontend` on every other computer that runs the app, because the packages changed.
7. **Ask a clinician** to confirm the GHQ-12 levels (0-2 low, 3-6 moderate, 7-12 high), and to check the wording of the support message. Add a verified local crisis number to it, in `frontend/src/components/AssessmentModal.jsx`.
8. **Check the contact details** on the public pages. The phone number and address look like placeholders.

Everyone has to sign in again if you change `JWT_ACCESS_SECRET`.

## Unfinished

- Terms and Privacy pages do not exist. An app with health data needs them before launch.
- The contact form opens the visitor's email app, because there is no backend for it.
- "High-risk monitoring" and "Content" in the admin area are still placeholders, and are out of the menu.
- The prediction model was saved with scikit-learn 1.6.1, but another version (1.8.0) is installed. Install 1.6.1 or train it again.
- Sign-in tokens are kept in the browser's local storage. Secure cookies would be safer, but need a larger change.
- Limits are counted in memory. Running several servers needs a shared store such as Redis.

## Old files you can probably delete

Nothing uses these. I left them for you to look through.

- Backend: `controllers/groupController.js`, `controllers/workoutController.js`, `controllers/meal.controller.js`, `routes/groupRoutes.js`, `routes/otpRoutes.js`, `services/geminiService.js`, `config/db.js` and the `MealLog` model.
- Frontend: the files listed under `UNUSED` in `frontend/eslint.config.js`, `utils/circle.js`, and large images in `public/`, such as `hero.png` and `aboutus.png`.

## Everyday commands

| Where | Command | What it does |
|---|---|---|
| `backend` | `npm start` | Runs the API with your `.env` |
| `backend` | `npm run dev:demo` | Runs it with demo data |
| `backend` | `npm test` | Runs all tests. Needs MongoDB installed, but never uses its data |
| `frontend` | `npm run dev`, `npm run build`, `npm test` | Runs, builds, tests |
| `backend/flask` | `pip install -r requirements.txt`, then `python app.py` | Runs trend prediction |
