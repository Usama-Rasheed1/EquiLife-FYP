# Decisions

Choices made without asking, with the reason for each. The safer option was taken every time.

| # | Decision | Why |
|---|---|---|
| 1 | Work on the existing `claude-overnight` branch. | It already existed and matched `main`. |
| 2 | `frontend/.env` was found but not opened. | The rules forbid looking at real settings. Builds here pass their own values. |
| 3 | Tests run on `mongodb-memory-server`, with a mocked mailer. | No MongoDB is installed, and no real database or mailbox may be used. |
| 4 | `zod` for input validation and `helmet` for security headers. | Both are small and widely used, and avoid hand-written checks. |
| 5 | GHQ-12 bands are now 0-2 Low, 3-6 Moderate, 7-12 High. | The app scores 0-0-1-1 (maximum 12), and 3 is a commonly used cut-off for that scoring. **A clinician should confirm these bands.** |
| 6 | A positive answer to PHQ-9 question 9 shows a calm support message, without a specific phone number. | A wrong crisis number would be harmful. Please add a verified local one. |
