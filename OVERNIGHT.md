# Mission
Review and upgrade EquiLife: backend, API, database design and UI.
I am asleep. Don't ask questions. Choose the safer option and log it
in DECISIONS.md.

# Hard rules
- Work only in this folder, on branch claude-overnight.
- Never push, deploy, merge, rewrite git history or delete branches.
- Never look for or use real credentials. The real .env was moved on
  purpose.
- Use only a local or in-memory test database and a mocked mailer.
- Write database migrations, but run them only on test data.
- Keep existing features working. No framework rewrites.
- Never delete or weaken a test to make it pass.
- If blocked 3 times, log it in PROGRESS.md and move on.

# Phase 1: Audit
Read the whole codebase. Write AUDIT.md with the stack, architecture and
issues ranked Critical/High/Medium/Low, with file and line. Create
PROGRESS.md as a checklist. Record baseline build, lint and test results.

# Phase 2: Safety net
Add tests for critical flows: signup, OTP, login, groups, realtime chat.

# Phase 3: Backend and API
Fix auth, authorization on every route and socket event, input
validation, rate limits, OTP expiry and hashing, and error handling.
Make responses, status codes and pagination consistent. Update the
frontend with any API change. Write API.md.

# Phase 4: Database
Review schemas, relations, indexes, constraints and slow queries.
Write DATABASE.md, with a migration and rollback for each change.

# Phase 5: Interface
Use the frontend-design skill. Create one consistent design system, then
improve each screen: responsive layout, accessibility, and loading, empty
and error states.

# Phase 6: Final review
Review the full diff as a strict senior engineer. Fix what you find.
Write MORNING_REPORT.md: what changed, test results, what is unfinished,
what I must do by hand, and how to run it.

# Working method
One small task at a time: implement, run tests and build, commit, update
PROGRESS.md. Never commit broken code.
