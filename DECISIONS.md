# Decisions

Choices made without asking, with the reason for each. The safer option was taken every time.

| # | Decision | Why |
|---|---|---|
| 1 | Work on the existing `claude-overnight` branch. | It already existed and matched `main`. |
| 2 | `frontend/.env` was found but not opened. | The rules forbid looking at real settings. Builds here pass their own values. |
| 3 | Tests start their own throwaway MongoDB process, with a temporary folder and a random port, and a mocked mailer. | A MongoDB service is running on this computer (port 27017) and may hold real data. It was never connected to, and the test setup refuses that port. |
| 4 | `zod` for input validation and `helmet` for security headers. | Both are small and widely used, and avoid hand-written checks. |
| 5 | GHQ-12 bands are now 0-2 Low, 3-6 Moderate, 7-12 High. | The app scores 0-0-1-1 (maximum 12), and 3 is a commonly used cut-off for that scoring. **A clinician should confirm these bands.** |
| 6 | A positive answer to PHQ-9 question 9 shows a calm support message, without a specific phone number. | A wrong crisis number would be harmful. Please add a verified local one. |
| 7 | New passwords need at least 8 characters (was 5). Existing passwords still work. | Five is too easy to guess. |
| 8 | Signing up with an email that is already verified still says so. All other code screens give the same answer for every email. | Hiding it at signup would confuse real people. Signup is rate limited. |
| 9 | Someone who signs up again before verifying replaces the earlier name and password. | Otherwise a stranger could claim an email in advance with a password they know. |
| 10 | Deleting a user deletes their health records but keeps their chat messages as "Deleted user". | Privacy for private data, and group conversations still make sense. |
| 11 | Admins no longer receive health data, photos or birth dates in the user list. | They do not need them to manage accounts. |
| 12 | Unused backend files (groups, workouts, `meal.controller.js`, `otpRoutes.js`, empty files) were left in place. | They were not mine to delete. They are listed in the morning report. |
| 13 | `goalSeed.js` now does nothing. | It deleted every user's goals. |
| 14 | Admin accounts are created with `ADMIN_EMAIL` and `ADMIN_PASSWORD`, not fixed passwords. | The old passwords are public in the code. |
| 15 | Your running server on port 5001 was left alone. The demo server used port 5101. | It is your program and may use real data. Two read-only requests to public addresses reached it by accident. |
| 16 | Trend prediction now needs five weeks with all three assessments. | The old version sent empty values to the model, which makes the result meaningless. |
