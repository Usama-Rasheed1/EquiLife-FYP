# EquiLife database

MongoDB, through Mongoose. **No migration here has been run on a real database.** They were tested only on throwaway test data.

## Collections and relations

| Collection | Holds | Points to |
|---|---|---|
| `users` | Account, body measurements, role, points | |
| `otps` | One-time codes, hashed. Removed automatically after an hour | user |
| `assessments` | Questions and scoring of GAD-7, PHQ-9, GHQ-12 | |
| `assessmentresults` | Every completed assessment with its answers | user, assessment |
| `assessmentattempts` | One row a day for each assessment, which enforces the daily limit | user |
| `weeklyassessmentsummaries` | Latest score of each kind per week, for charts | user |
| `goals` | Active and completed goals | user |
| `gamifications` | Challenges and streak, one per user | user |
| `dailylogs` | Food totals for one day | user |
| `mealitems` | One eaten item, with the food's values copied in | daily log, food |
| `foods` | Built-in and custom foods | user, for custom foods |
| `diets` | Older daily food record. No longer written by the website | user |
| `exercisepredefineds`, `exercisecustoms` | Exercises | user, for custom ones |
| `exerciselogs` | Exercise by weekday | user, exercise |
| `messages` | Group chat | user |
| `notifications` | Reminders | user |

MongoDB does not enforce these links. The server does: every query on private data includes the user's id, and deleting a user deletes their private records (`backend/services/userDeletion.js`). Chat messages stay and show "Deleted user".

## Rules the database now guarantees

| Rule | Unique index | Before |
|---|---|---|
| One attempt per assessment per day | `assessmentattempts {userId, assessmentType, dayKey}` | Two quick requests created two |
| One active goal of each type | `goals {userId, goalType}` where `isActive` | Two quick requests created two |
| One live code per person and purpose | `otps {userId, purpose}` | A reset code could verify an email |

These already existed: one account per email, one gamification profile per user, one summary per week, one food log per day, one row per exercise and day.

Challenge check-ins use a version number, so two at the same moment cannot award points twice.

## Slow queries

| Query | Before | Now |
|---|---|---|
| Chat history | Read every message in the database, returned all of the group's | Index on group and id, 50 at a time |
| Latest score, history | Read every result of every user | Index on user, assessment and date |
| Leaderboard, admin user list | Read every user | Index on role and points, role and date |
| Reported messages | Read every message | Small index holding only reported messages |
| Custom foods and exercises | Read all of them | Index on the owner |
| Available goals | 12 to 18 queries one goal at a time | One query for active goals, one per goal type for values |

`backend/tests/migrations.test.js` checks that these use an index and need no sorting in memory. Fifteen indexes that were unused or repeated others were removed, because each one slows down writing.

## Migrations

Files are in `backend/migrations/`. Each can be run again if it stops halfway. Changed documents are copied to a `_backup_...` collection first, and the rollback puts them back.

| Migration | What it does | Rollback |
|---|---|---|
| `001-otp-purpose` | Removes old codes, which last 5 minutes, and sets up the new indexes | Restores the old index. Current codes are removed |
| `002-super-admin-role` | Changes `superadmin` to `super admin` | Restores the old spelling |
| `003-assessment-severity` | Corrects GHQ-12 labels, which were always "Low". Marks PHQ-9 results that mentioned self-harm | Restores the documents |
| `004-week-start-dates` | Fills in the missing Monday of each weekly summary | Restores the documents |
| `005-attempt-day` | Adds the day to each attempt | Removes it |
| `006-exercise-weeks` | Moves weeks that wrongly start on Sunday to Monday, and adds up any doubles | Restores the documents |
| `007-goal-active` | Marks active goals, and removes older duplicates of an active goal | Restores the documents and duplicates |
| `008-indexes` | Adds 13 indexes and removes 15 | Reverses both |

### Run them

1. Stop the server.
2. Back up: `mongodump --uri="<your MONGO_URI>" --out=backup-before-migration`
3. In `backend`, look at what would run. This changes nothing: `npm run migrate`
4. Apply: `npm run migrate -- up --yes`
5. Start the new server.

Run them **before** starting the new server. Otherwise exercise logs saved under Sunday stay hidden until you do.

### Roll back

- The last one: `npm run migrate -- down 1 --yes`
- All of them: `npm run migrate -- down 8 --yes`

A rollback restores documents as they were when the migration ran, so later edits to those same documents are lost. After the app has been used for a while, restoring the full backup is not a better option either: decide case by case.

The `_backup_...` collections contain health data. Delete them once you are happy with the result.

## Known limits

- Meal items and their daily totals are saved in separate steps, because a single MongoDB server has no transactions. Totals are recalculated from the items on every change, so they correct themselves.
- `users.activeChallenges`, `users.completedChallenges`, `users.badges`, `dailylogs.totalCaloriesBurned` and the `meallogs` model are unused. They were left in place.
- Points earned by cheating before this change cannot be told apart from real ones.
