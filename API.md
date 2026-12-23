# EquiLife API

Base address: `http://localhost:5001` in development. All bodies are JSON, up to 1 MB.

## Conventions

**Sign-in.** Send `Authorization: Bearer <accessToken>`. A token lasts one day. It stops working early if the password changes or the account is deleted.

**Success.** Always `{ "ok": true, ... }` with named fields. Nothing returns a bare list. Creating something returns 201, everything else 200.

**Errors.** Always the same shape:

```json
{ "ok": false, "code": "VALIDATION_ERROR", "message": "Enter a valid email address", "errors": [{ "field": "email", "message": "Enter a valid email address" }] }
```

`message` can be shown to people. Use `code` in programs. `errors` appears only for invalid input.

| Status | Meaning | Common codes |
|---|---|---|
| 400 | The input is not valid | `VALIDATION_ERROR`, `INVALID_JSON`, `INVALID_CODE`, `INCOMPLETE_ANSWERS`, `NEEDS_DATA` |
| 401 | Not signed in, or the session ended | `NO_TOKEN`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | Signed in, but not allowed | `FORBIDDEN`, `EMAIL_NOT_VERIFIED` |
| 404 | It does not exist, or it belongs to someone else | `NOT_FOUND` |
| 409 | It clashes with something that exists | `EMAIL_TAKEN`, `ALREADY_TAKEN_TODAY`, `GOAL_ALREADY_ACTIVE`, `CONFLICT` |
| 413 | The body is too large | `TOO_LARGE` |
| 429 | Too many requests or attempts | `RATE_LIMITED`, `TOO_MANY_ATTEMPTS`, `TOO_MANY_CODES` |
| 500, 503 | A problem on the server, or a helper service is down | `SERVER_ERROR`, `PREDICTOR_UNAVAILABLE`, `SUGGESTION_UNAVAILABLE` |

**Pages.** Lists marked *paged* accept `?page=1&limit=50` and add `"pagination": { "page", "limit", "total", "pages" }`.

**Dates.** Days are `YYYY-MM-DD`.

## Accounts: `/api/auth`

| Method and path | Sign-in | Body | Returns |
|---|---|---|---|
| POST `/register` | | `fullName, email, password` | 201 `user`; mails a code |
| POST `/verify-email-otp` | | `email, otp`, and the `password` typed at signup | `accessToken, role, user`. If someone else signed up with the same email in between, this password replaces theirs |
| POST `/resend-email-otp` | | `email` | The same answer for every email |
| POST `/login` | | `email, password` | `accessToken, role`. An unverified account gets 403 with `requiresOTPVerification: true` and a new code |
| POST `/request-password-reset` | | `email` | The same answer for every email |
| POST `/verify-reset-otp` | | `email, otp` | Checks the code without using it up |
| POST `/reset-password` | | `email, otp, newPassword` | Ends all sessions |
| GET `/profile` | Yes | | `user` |
| PUT `/profile` | Yes | any of `fullName, gender, dob, heightCm, weightKg, profilePhoto` | `user`, with BMI, BMR and calories worked out by the server |
| POST `/fitness-calculations` | Yes | any of `weight, height, dob, gender` | `user` |
| POST `/change-password` | Yes | `currentPassword, newPassword` | A new `accessToken`; ends all other sessions |

Passwords need 8 to 72 characters. Codes have six digits, last 5 minutes and allow 5 attempts. An account can receive 5 codes an hour for each purpose.

## Assessments: `/api/assessments`

| Method and path | Sign-in | Body or query | Returns |
|---|---|---|---|
| GET `/` | | | `assessments` |
| GET `/:assessmentId/questions` | | id, name or short name | `assessment` with `questions` |
| POST `/:assessmentId/submit` | Yes | `answers: { "0": 2, "1": 0, ... }`, one option number for every question | 201 `result: { totalScore, severityLabel, needsSupport, ... }`. Once a day for each assessment |
| GET `/user/history` | Yes | paged | `results` |
| GET `/user/latest-scores` | Yes | | `latestScores: { anxiety, depression, wellbeing }` |
| GET `/user/weekly-trends` | Yes | `weeks` (1-52) | `weeklyTrends`, newest first, `null` for missed weeks |
| GET `/user/graph-trends` | Yes | | `graphData: { weeks, anxiety, depression, wellbeing }` |
| GET `/user/trend-prediction` | Yes | | `available: true, trend`, or `available: false, weeksCompleted, weeksNeeded` |
| POST `/user/generate-suggestion` | Yes | `assessmentType` | `suggestion`, based on the stored result |

`needsSupport` is true when a PHQ-9 answer mentions thoughts of self-harm. Always show support information when it is set, whatever the score.

## Goals: `/api/goals` (sign-in required)

| Method and path | Body | Returns |
|---|---|---|
| GET `/` | | `goals`, with progress brought up to date |
| GET `/available` | | `availableGoals`, each with `canStart, hasBaseValue, hasActiveGoal, currentValue` |
| GET `/latest-assessments` | | `latestAssessments: { gad7, phq9, ghq12 }` |
| POST `/start` | `goalType`, and for `weight` an optional `improvementDirection` | 201 `goal` |
| POST `/:goalId/restart` | | `goal` |
| DELETE `/:goalId` | | |

Goal types: `weight, gad7, phq9, ghq12, protein, calories_burned`.

## Fitness: `/api/fitness`

| Method and path | Sign-in | Body or query | Returns |
|---|---|---|---|
| GET `/predefined` | | | `exercises` |
| GET, POST `/custom` | Yes | `name, type, caloriesPerMinute or caloriesPerRep, intensity` | `exercises` / 201 `exercise` |
| PUT, DELETE `/custom/:id` | Yes | any of the fields above | `exercise` |
| POST `/log` | Yes | `exerciseId, exerciseModel, day, date`, and `duration` or `reps` | `log, wasIncremented`. Logging it again on the same day adds to it |
| GET `/logs/week` | Yes | `date` or `weekStart` | `weekStart` (a Monday), `activities: { Monday: [], ... }` |
| PUT, DELETE `/log/:id` | Yes | `duration` or `reps` | `log` |

## Food: `/api/foods`, `/api/meals`, `/api/nutrition`

| Method and path | Sign-in | Body or query | Returns |
|---|---|---|---|
| GET `/api/foods/predefined` | | | `foods` |
| GET, POST `/api/foods/custom` | Yes | `name, calories, protein, carbs, fat, grams` | `foods` / 201 `food` |
| POST `/api/meals/log` | Yes | `date, mealType, foodId, quantity` | 201 `mealItem, dailyLog` |
| GET `/api/meals/daily` | Yes | `date` | `dailyLog, meals: { Breakfast, Lunch, Dinner, Snacks }` |
| GET `/api/meals/history` | Yes | `range` (week, month, year), `date` | `data` |
| PUT, DELETE `/api/meals/:id` | Yes | `quantity` | `mealItem, dailyLog` |
| GET, POST `/api/nutrition` | Yes | `breakfast, lunch, dinner` | `diet`. Older format, kept for existing records |
| GET `/api/nutrition/history` | Yes | `limit` | `history` |

## Challenges: `/api/gamification` (sign-in required)

| Method and path | Body | Returns |
|---|---|---|
| GET `/profile`, POST `/init` | | `profile` (and `userXP`) |
| GET `/challenges` | | `challenges` |
| POST `/challenge/start` | `challengeId` | 201 `profile` |
| POST `/challenge/update` | `challengeId` | `isCompleted, pointsEarned, profile`. Once a day for each challenge |
| POST `/challenge/delete` | `challengeId` | `profile` |
| GET `/leaderboard`, GET `/rank` | | `leaderboard` / `rank, totalPoints` |

## Notifications: `/api/notifications` (sign-in required)

GET `/` (paged) returns `notifications, unreadCount`. GET `/unreadCount`. POST `/:id/read`. POST `/init`.

## Chat messages: `/api/messages` (sign-in required)

| Method and path | Body or query | Returns |
|---|---|---|
| GET `/` | `groupName`, `limit` (up to 100), `before` (id of the oldest message you have) | `messages` oldest first, `avatars` by sender id, `hasMore` |
| POST `/` | `groupName, content` | 201 `message`; also sent live to the group |
| GET `/:messageId` | | `message`, with `reportedByCurrentUser` |
| POST `/:messageId/report-abuse` | | `abuseCount`. Once per person |

## Live chat (Socket.IO)

Connect using WebSocket with `auth: { token }`. Without a valid token the connection is refused. The server takes the person's id and name from the token and ignores any sent by the client.

| Send | Payload | Reply |
|---|---|---|
| `joinGroup`, `leaveGroup` | `{ groupName }` | `{ ok }` |
| `sendMessage` | `{ groupName, message, clientTempId }`, up to 2,000 characters | `{ ok, message }` or `{ ok: false, code, error }` |
| `startTyping`, `stopTyping` | `{ groupName }` | `{ ok }` |

| Receive | Payload |
|---|---|
| `receive_message` | The saved message, with `avatar` and `clientTempId` |
| `message_deleted` | `{ id, groupName }` |
| `user_joined`, `user_left` | `{ userId, sender }` / `{ userId }` |
| `user_typing`, `user_stopped_typing` | `{ groupName, userId, sender }` |

Limits: 10 messages and 40 other events every 10 seconds. Groups: The Lounge, Mind Matters, Fit Focus, Nutrition Corner, Meditation Group.

## Admin: `/admin`

| Method and path | Role | Returns |
|---|---|---|
| GET `/users` | admin | `users`, paged, with `search`. No health data |
| PATCH `/verify-user/:userId` | admin | `user` |
| DELETE `/user/:userId` | admin | Also deletes that person's private records |
| GET `/community/reported-messages` | admin | `messages`, paged |
| DELETE `/community/message/:messageId` | admin | |
| GET `/admin-users` | super admin | `admins`, paged, with `search` |
| POST `/admin-user` | super admin | `fullName, email, password` → 201 `admin` |
| DELETE `/admin-user/:userId` | super admin | |

## Request limits

| What | Limit |
|---|---|
| Everything together | 1,000 a minute per address |
| Asking for a code, signing up | 10 in 10 minutes per address |
| Checking a code | 20 in 15 minutes per address and email |
| Failed sign-ins | 10 in 15 minutes per address and email, 50 per address |
| Changing password | 10 in 15 minutes per person |
| AI suggestions | 20 an hour per person |
| Messages over REST | 30 a minute per person |
| Reports | 30 in 10 minutes per person |

Counts are kept in memory. With more than one server process, each counts separately.

## Changes from the old API

- Lists are now inside named fields: `foods`, `exercises`, `messages`, `users`, `admins`.
- `/api/messages` needs sign-in and is paged. `sender` in the body is ignored.
- Invalid tokens return 401 instead of 403. Duplicates return 409 instead of 400.
- `PUT /api/auth/profile` no longer changes passwords.
- Removed: `/debug/rooms/:room`, `/api/gamification/debug/status`, `/api/gamification/challenge/complete`.
