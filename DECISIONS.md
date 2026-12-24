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
| 17 | The general limit is 1,000 a minute per address (first set to 300). | A campus or a mobile network can share one address. Sign-in, codes, messages and reports keep their own strict limits. |
| 18 | A weight goal is refused when its target would be below BMI 18.5. | The app should not encourage unsafe weight loss. |
| 19 | Claims on the public pages that nothing in the project supports were removed: 3,000+ users, 5+ countries, a 4.7 rating, 24x7 emergency help, a team of clinicians and a premium tier. | They could mislead people about their health care. Put back any that are true. |
| 20 | The contact form opens the person's own email app. | There is no backend for it, and the old form only pretended to send. |
| 21 | Links to Terms and Privacy pages were removed. | The pages do not exist. An app with health data needs them before launch. |
| 22 | The wellness index only uses real data, with a GHQ-12 maximum of 12. | The old one filled gaps with invented values. |
| 23 | Labels such as "low metabolism" were dropped, and BMI and body fat ranges are shown for adults only. | The formulas do not support them. |
| 24 | The "Get Help" button was removed. Support is now shown with the check-in result. | It led nowhere. |
| 25 | "High-risk monitoring" and "Content" are out of the admin menu. Their addresses still work. | They are placeholders without a function. |
| 26 | People without a photo get their initials, not a gendered picture. | It works for everyone. |
| 27 | The profile is no longer stored in the browser, only the sign-in token. | Health data should not stay on a shared computer. |
| 28 | Goals, Challenges and a Snacks meal were added to the interface. | The backend had them, but people could hardly find them. |
| 29 | Old interface components that nothing uses were kept and excluded from lint. | You may want to look through them before deleting. The list is in `frontend/eslint.config.js`. |
| 30 | When an email is confirmed, the password typed at signup by the person holding the code is the one that counts. | Otherwise someone else could sign up with the same email in between, and the owner's code would confirm the stranger's password. |
| 31 | `OVERNIGHT.md` was not found, so the mission text pasted at the start was followed. | You confirmed this later, and the text is now saved word for word as [OVERNIGHT.md](OVERNIGHT.md). |
| 32 | Mongoose 9, nodemailer 11 and node-cron 4 replace older major versions. Tailwind moved to 4.3. | Their old versions had critical or high vulnerabilities without a smaller fix. All tests pass on the new ones. |
| 33 | The two five-week demo scripts now need `SEED_USER_EMAIL` or `SEED_USER_ID`. | They ignored that setting, used a real person's email address, and one fell back to the first user it found. Made-up health data must not land on the wrong account. |
| 34 | `seedChallenges.js` now does nothing, and `recalculateBMR.js` takes a user id. | The first could never start, because its model does not exist. The second only worked for one fixed user. |
