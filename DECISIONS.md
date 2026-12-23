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
