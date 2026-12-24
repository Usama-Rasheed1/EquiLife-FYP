# EquiLife audit

Audited at commit `48fc0ab` on branch `claude-overnight`, before any change. Line numbers refer to that commit.
Status of each fix is tracked in [PROGRESS.md](PROGRESS.md).

## Stack

| Part | Technology |
|---|---|
| Frontend (`frontend/`) | React 19, Vite 6, React Router 7, Tailwind CSS 4, Redux Toolkit, Recharts 3, Socket.IO client |
| Backend (`backend/`) | Node, Express 5, Mongoose 8, Socket.IO 4, JWT, bcryptjs, nodemailer, node-cron |
| Database | MongoDB |
| Trend prediction (`backend/flask/`) | Flask and a scikit-learn random forest stored as a pickle |
| AI suggestions | OpenRouter API, called from the backend |

## Architecture

- The browser calls the Express REST API under `/api/*` and `/admin/*`, with a 1-day JWT kept in `localStorage`.
- Chat history loads over REST. Live messages go over Socket.IO. The five groups are fixed names in `frontend/src/pages/Community.jsx`; there is no groups collection in use.
- The browser calls the Flask predictor directly at `http://127.0.0.1:5000`.
- Two cron jobs run inside the web process: a weekly assessment reminder and a bi-weekly fitness reminder.
- Nutrition is stored twice: `DailyLog` + `MealItem` (current) and `Diet` (legacy).

## Baseline before any change

| Check | Result |
|---|---|
| Frontend build | Pass. One 1,202.89 kB JS chunk (330.54 kB gzip), with a size warning |
| Frontend lint | Fail. 74 problems: 62 errors, 12 warnings |
| Frontend tests | None exist |
| Backend syntax check | Pass |
| Backend lint | None configured |
| Backend tests | Fail. `npm test` is the placeholder that exits with 1 |
| `npm audit`, backend | 18 vulnerabilities: 3 critical, 8 high, 7 moderate |
| `npm audit`, frontend | 27 vulnerabilities: 3 critical, 17 high, 5 moderate, 2 low |

## Status of Critical and High issues

Checked against the code and the tests after all changes.

| ID | Status | Evidence |
|---|---|---|
| C1 | Fixed | Role checks on every admin route. Test: normal users and visitors are refused on every admin route |
| C2 | Fixed | The socket needs a valid token, and the sender comes from it. Tests: no token cannot connect, nobody can post as someone else |
| C3 | Fixed | All message routes need sign-in, and the sender comes from the token. Test: history needs sign-in |
| C4 | Fixed | The prompt is built fresh each time and never logged. Test: one person's data never reaches another person's AI prompt |
| C5 | Fixed | Bands match the 0 to 12 scale. Test: GHQ-12 reports high distress at 12. A clinician should confirm the bands |
| C6 | Fixed | Any such answer shows a support message. Test: any sign of self-harm is flagged, and seen in Chrome |
| H1 | Fixed | `crypto.randomInt` and a keyed hash. Test: the stored hash is not a plain hash |
| H2 | Fixed | One record for each purpose. Test: a reset code cannot verify an email |
| H3 | Fixed | Counted in one database step. Test: parallel guesses cannot exceed five |
| H4 | Fixed | In production no code is printed. Checked in `emailService.js` |
| H5 | Fixed | The profile update refuses passwords. Test: changing the password needs the current one |
| H6 | Fixed | A token version ends old sessions. Test: the same one, and open chats close |
| H7 | Fixed | At least 8 characters. Test: short passwords are refused everywhere |
| H8 | Fixed | Every body, query and id is checked. Test: database operators are refused |
| H9 | Fixed | All questions must be answered. Test: empty, partial and invalid answers are refused |
| H10 | Fixed | Points come from the server's own list. Test: points cannot be claimed early or twice |
| H11 | Fixed | Advice is looked up by the exact level. Test: moderately severe has its own advice |
| H12 | Fixed | Signup asks for a signup code. Checked in `OTPVerification.jsx` |
| H13 | Fixed | The same answer for every email. Test: resend and reset do not reveal accounts. Signup still says when an email is taken, see decision 8 |
| H14 | Fixed | Listed websites only, 1 MB limit, security headers, one error handler. Test: only listed websites may call the API |
| H15 | Fixed | JSON answers, and limits on all of these. Test: repeated failed sign-ins are slowed down |
| H16 | Fixed | Both routes are gone |
| H17 | Fixed | `Protected.jsx` guards them. Seen in Chrome, signed out and as a normal user |
| H18 | Fixed | Passwords come from the environment. Change the old ones on your real database |
| H19 | Fixed | Test: people who took an assessment last week are not reminded |
| H20 | Fixed | `npm audit` finds 0 vulnerabilities in both packages. All tests, 38 screen checks and 6 user flows pass on the new versions |

## Status of Medium and Low issues

Checked against the code. The line numbers in the tables below refer to the original code.

| ID | Status | Note |
|---|---|---|
| M1 to M22 | Fixed | Some of the old code is still in unused files, for example the hard-coded email in `WellnessChart.jsx` (M14) |
| M23 | Partly fixed | The address is a setting (`PREDICTOR_URL`) and debug mode is off. The model still needs scikit-learn 1.6.1, or new training |
| L1, L2 | Left on purpose | Nothing uses these files. They are listed in MORNING_REPORT.md so you can decide |
| L3 to L6 | Fixed | |
| L7 | Fixed | All scripts use `MONGO_URI`. Several could no longer start at all. Now a test runs every seed and maintenance script |
| L8 | Partly fixed | The contact form opens the visitor's email app. Terms and Privacy pages do not exist, and the dead links are gone |

## Critical

| ID | Issue | Where |
|---|---|---|
| C1 | Any signed-in user can delete any account, including super admins. Any signed-in user can also read reported messages, delete any message and verify any account. These four routes check the token but not the role. | `backend/routes/adminRoutes.js:9, 23, 135, 155` |
| C2 | The chat socket has no authentication. The server trusts the user id the client sends, so anyone can post as anyone, from any website. | `backend/socket.js:11-13, 21, 49` |
| C3 | `POST /api/messages` needs no login and accepts any `sender`. Reading messages needs no login either and exposes names and photos. | `backend/routes/messageRoutes.js:6, 8, 11`, `backend/controllers/messageController.js:8` |
| C4 | One user's assessment data leaks into other users' AI prompts. The shared prompt string is appended to on every request and never reset, so ages, scores and severities pile up and are sent to OpenRouter. The prompt is also printed to the log. | `backend/services/openrouterService.js:15, 47-51, 62` |
| C5 | GHQ-12 results always say "Low" distress. The questions are scored 0-0-1-1, so the maximum is 12, but "Moderate" only starts at 13. A person reporting maximum distress is told their distress is low. | `backend/controllers/assessmentController.js:32-36`, `frontend/src/components/AssessmentModal.jsx:43-53`, scoring in `backend/scripts/seedAssessments.js` |
| C6 | Nothing happens when someone reports thoughts of self-harm. PHQ-9 question 9 is scored like the others, and no support information is shown. | `backend/controllers/assessmentController.js:153-173`, `frontend/src/components/AssessmentModal.jsx` |

## High

| ID | Issue | Where |
|---|---|---|
| H1 | Codes come from `Math.random`, which is predictable, and are stored as unsalted SHA-256. All 900,000 values can be reversed instantly from a database copy. | `backend/utils/otpHelpers.js:4-10` |
| H2 | Email verification and password reset share one code record, so a code issued for one purpose works for the other. | `backend/models/OTP.js`, `backend/controllers/otpController.js:345` |
| H3 | The wrong-code counter is read, then written. Parallel guesses can get past the 5-attempt limit. | `backend/controllers/otpController.js` (all three verify functions) |
| H4 | One-time codes are printed to the server log when SMTP is not set up, even in production. | `backend/utils/emailService.js:68-71` |
| H5 | A password can be changed through the profile update without the current password. | `backend/controllers/authController.js:94-99` |
| H6 | Old sessions stay valid after a password change or reset. | `backend/middleware/authMiddleware.js`, `backend/utils/token.js` |
| H7 | Password reset accepts any new password, including one character. The minimum elsewhere is 5. | `backend/controllers/otpController.js:399` onward |
| H8 | Request bodies are not type-checked. Objects can reach MongoDB queries (operator injection), and wrong types cause 500 errors. | All controllers, for example `authController.js:33` |
| H9 | Partly answered or empty assessments are accepted and give a falsely low score. Non-numeric keys crash the request. | `backend/controllers/assessmentController.js:153-173` |
| H10 | Users can award themselves any XP by sending their own challenge object, or finish a challenge instantly. | `backend/controllers/gamificationController.js:81-83, 231` |
| H11 | People with "Moderately severe" depression are shown the weaker "Moderate" advice, because the text match hits the shorter word first. | `frontend/src/components/AssessmentModal.jsx:183-184` |
| H12 | Pressing Resend on the signup screen requests a password reset instead of a signup code. | `frontend/src/components/OTPVerification.jsx:104` |
| H13 | Resend, reset and verify reveal whether an email has an account. | `backend/controllers/otpController.js` |
| H14 | CORS allows every website, request bodies can be 50 MB, there are no security headers, and there is no central 404 or error handler. | `backend/app.js:6-23` |
| H15 | Rate limits return plain text. The code-verify limit is keyed on an unvalidated body value. AI suggestions, chat, reports and password change have no limit. | `backend/middleware/rateLimiters.js` |
| H16 | `/debug/rooms/:room` and `/api/gamification/debug/status` are public and list chat members and user counts. | `backend/app.js:56`, `backend/routes/gamificationRoutes.js` |
| H17 | Dashboard and admin pages have no route guard. | `frontend/src/App.jsx` |
| H18 | The seed scripts contain fixed admin passwords (`admin123`, `superadmin123`). | `backend/scripts/seedAdminUsers.js` |
| H19 | The weekly reminder checks the wrong collection, so every user is reminded every week even if they already took an assessment. | `backend/server.js:48` |
| H20 | Dependencies with known critical and high vulnerabilities, including `ws` and `socket.io-parser`, which face the network. | both `package-lock.json` files |

## Medium

| ID | Issue | Where |
|---|---|---|
| M1 | Exercise weeks start on Sunday instead of Monday in time zones ahead of UTC, including Pakistan. | `backend/controllers/fitnessController.js:7-14`, `frontend/src/services/fitnessService.js` |
| M2 | A mental-health score of 0, the best result, is treated as missing, so goals cannot start from it or reach it. | `backend/controllers/goalController.js:38, 43, 48` |
| M3 | Mental-health goals never update after an assessment, and protein goals never update after a meal. | `assessmentController.js:107`, `mealController.js:18` |
| M4 | The "calories burned" goal reads a field nothing writes, so it can never progress. | `backend/controllers/goalController.js:60-69` |
| M5 | "One assessment per day" and "one active goal per type" are only checked in code, so two quick requests create duplicates. | `assessmentController.js:136`, `goalController.js:135` |
| M6 | Week numbers use a rolling 7 days since the last update, so regular use can stay in "Week 1" forever. `weekStartDate` is never filled in. | `backend/controllers/assessmentController.js:221-232` |
| M7 | Deleting a user leaves all their health records, messages and codes behind. | `backend/routes/adminRoutes.js:126, 162` |
| M8 | Missing indexes: messages by group and time, assessment results by user, custom foods and exercises by user, user role and points. | `backend/models/*` |
| M9 | The OTP model declares the same TTL index twice, and several other indexes are redundant. | `backend/models/OTP.js:24, 46`, `DailyLog.js`, `AssessmentAttempt.js` |
| M10 | List endpoints return everything, with no pagination: messages, users, reports, assessment history. | several controllers |
| M11 | Invalid tokens and database errors both return 403. Error bodies differ (`error` or `message`), and some leak internal messages. | `authMiddleware.js:32`, `messageController.js:14, 69` |
| M12 | Users can log another user's private custom food by id. | `backend/controllers/mealController.js:31` |
| M13 | XP and streak updates are read, then written, so two quick clicks can award points twice. | `backend/controllers/gamificationController.js:142-228` |
| M14 | The wellness chart has a special case for one hard-coded email. Everyone else sees invented zero weeks. | `frontend/src/components/WellnessChart.jsx:41` |
| M15 | The dashboard shows a fixed "30% this week" and compares a day's intake with a week's exercise. | `frontend/src/pages/Dashboard.jsx` |
| M16 | Nutrition loads the current and legacy records at once, and the slower one overwrites the other. Editing can save macros as zero, and Snacks are never shown. | `frontend/src/pages/Nutrition.jsx` |
| M17 | The previous user's profile stays in `localStorage` after logout and shows for the next user. | `frontend/src/components/Layout.jsx`, Redux store |
| M18 | Notification links point to `/assessment` and `/fitness`, which do not exist. | `backend/utils/notificationTemplates.js:22, 29` |
| M19 | Fixed two-column sign-in pages and `px-28`/`px-32` padding break on phones. | `Signin.jsx`, `Signup.jsx`, `LandingPage.jsx`, `Aboutus.jsx`, `Contactus.jsx` |
| M20 | `bg-opacity-*` classes do not exist in Tailwind 4, so overlays turn solid black. | `Layout.jsx:68`, `Community.jsx:86`, `Nutrition.jsx:942` |
| M21 | Dialogs have no role, label or focus handling. Many clickable elements are plain `div`s. | `AppModal.jsx`, `Navbar.jsx`, `Community.jsx`, `Notifications.jsx` |
| M22 | Errors are hidden or shown with `alert()`. Ending a goal looks successful even when the server fails. | `Fitness.jsx`, `Goals.jsx`, `FitnessCalculations.jsx`, `CustomFoodModal.jsx` |
| M23 | The predictor address is hard-coded to the user's own machine, so it cannot work once deployed. Flask runs with `debug=True`. The model was saved with scikit-learn 1.6.1 and warns on 1.8.0. | `Assessment.jsx:147`, `backend/flask/app.py` |

## Low

| ID | Issue | Where |
|---|---|---|
| L1 | Dead code that cannot load, because it requires missing models: groups, workouts. | `controllers/groupController.js`, `controllers/workoutController.js`, `routes/groupRoutes.js` |
| L2 | Unused code: `meal.controller.js`, `otpRoutes.js`, `geminiService.js` (empty), three old gamification pages, `GoalProgress.jsx`, `AdminDashboard.jsx`. | backend and frontend |
| L3 | `@reduxjs/toolkit` and `react-redux` are imported but not listed as dependencies. | `frontend/package.json` |
| L4 | No code splitting. | `frontend/src/App.jsx` |
| L5 | Two spellings of the super admin role in the User enum; only one is honoured. | `backend/models/User.js:100`, `roleMiddleware.js` |
| L6 | No graceful shutdown or start-up check of required settings. A failed database connection leaves the process running but not serving. | `backend/server.js` |
| L7 | Seed scripts read different variable names, and one ignores the setting and always uses localhost. | `backend/scripts/` |
| L8 | The contact form does nothing. Terms and Privacy links go nowhere. | `Contactus.jsx`, footers |

## Claims for the owner to check

The site says "3,000+ Active Users", "5+ Countries", "4.7+ Avg Rating", "24×7 Emergency" and "a team of clinicians". Nothing in the code supports these. The emergency claim matters most, because someone in crisis might rely on it.
