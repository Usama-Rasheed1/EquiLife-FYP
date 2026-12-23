import { useEffect, useState } from 'react';
import AuthPage from './public/AuthPage';
import { Button, Field, Notice } from './ui';
import authService from '../services/authService';
import { startSession } from '../lib/session';

const CODE_SECONDS = 5 * 60;
const RESEND_SECONDS = 30;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Asks for the six-digit code that was emailed. Calls onSuccess(response, code). */
export default function OTPVerification({
  email, onSuccess, onBack, backLabel = 'Back',
  verifyFunc = authService.verifyEmailOTP,
  resendFunc = authService.resendEmailOTP,
  expectToken = true,
  title = 'Check your email',
  submitLabel = 'Confirm email',
  sentence = 'We sent a six-digit code to',
}) {
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [resent, setResent] = useState(false);
  const [sentAt, setSentAt] = useState(() => Date.now());
  const [now, setNow] = useState(sentAt);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, Math.floor((now - sentAt) / 1000));
  const left = Math.max(0, CODE_SECONDS - elapsed);
  const wait = Math.max(0, RESEND_SECONDS - elapsed);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setResent(false);
    setBusy(true);
    try {
      const response = await verifyFunc(email, otp);
      if (expectToken) startSession(response.accessToken);
      onSuccess(response, otp);
    } catch (err) {
      setError(err.message);
      setOtp('');
      setBusy(false);
    }
  };

  const resend = async () => {
    setError('');
    setResent(false);
    setResending(true);
    try {
      await resendFunc(email);
      setSentAt(Date.now());
      setNow(Date.now());
      setOtp('');
      setResent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthPage title={title} intro={<>{sentence} <strong className="break-all text-ink">{email}</strong>. It can take a minute to arrive. Check your spam folder too.</>}>
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required autoFocus
          value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
          hint={left > 0 ? `This code works for ${clock(left)} more.` : 'This code has run out. Send a new one.'}
        />
        {error && <Notice kind="bad">{error}</Notice>}
        {resent && <Notice kind="good">A new code is on its way. Older codes no longer work.</Notice>}
        <Button type="submit" busy={busy} disabled={otp.length !== 6 || left === 0} className="w-full">{submitLabel}</Button>
      </form>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button kind="secondary" busy={resending} disabled={wait > 0} onClick={resend}>{wait > 0 ? `Send a new code in ${wait} s` : 'Send a new code'}</Button>
        <Button kind="quiet" onClick={onBack}>{backLabel}</Button>
      </div>
    </AuthPage>
  );
}
