# Email codes

`OTPVerification.jsx` asks for the six-digit code that was emailed. It is used after signing up, when signing in with an unconfirmed email, and when resetting a password.

| Prop | Meaning |
|---|---|
| `email` | Where the code was sent |
| `verifyFunc(email, code)` | Checks the code. Required |
| `resendFunc(email)` | Sends a new code. Sends an email confirmation code by default |
| `onSuccess(response, code)` | Runs when the code is right |
| `expectToken` | `true` stores the returned sign-in token. Use `false` for a password reset |
| `onBack`, `backLabel` | The way out |
| `title`, `sentence`, `submitLabel` | The words on the page |

A code works for 5 minutes, once, and for 5 attempts. A new one can be sent after 30 seconds, up to 5 an hour. The server enforces these limits, see [API.md](../../../API.md).
