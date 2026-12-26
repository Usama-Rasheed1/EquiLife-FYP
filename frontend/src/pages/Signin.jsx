import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import AuthPage from '../components/public/AuthPage';
import OTPVerification from '../components/OTPVerification';
import { Button, Field, Notice, PasswordField } from '../components/ui';
import { afterSignIn } from '../lib/roles';
import { getToken, startSession } from '../lib/session';
import authService from '../services/authService';

export default function Signin() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  // Only when the page opens: signing in stores a token too, and then goes somewhere itself
  const [alreadyIn] = useState(() => Boolean(getToken()));

  const enter = (role) => navigate(afterSignIn(role, params.get('next')), { replace: true });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { accessToken, role } = await authService.login(email, password);
      startSession(accessToken);
      enter(role);
    } catch (err) {
      if (err.data?.requiresOTPVerification) setVerifying(true);
      else setError(err.message);
      setBusy(false);
    }
  };

  if (alreadyIn) return <Navigate to="/dashboard" replace />;
  if (verifying) return <OTPVerification email={email} verifyFunc={(address, otp) => authService.verifyEmailOTP(address, otp, password)} onSuccess={(res) => enter(res.role)} onBack={() => { setVerifying(false); setPassword(''); }} backLabel="Back to sign in" />;
  return (
    <AuthPage title="Welcome back" intro="Sign in to see how your week is going." footer={<>New here? <Link className="link" to="/signup">Create an account</Link></>}>
      {params.get('ended') && !error && <Notice className="mb-5">You were signed out. Sign in again to continue.</Notice>}
      {params.get('reset') && !error && <Notice kind="good" className="mb-5">Your password has changed. Sign in with the new one.</Notice>}
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <PasswordField label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <p><Link className="link" to="/forgot-password">Forgot your password?</Link></p>
        {error && <Notice kind="bad">{error}</Notice>}
        <Button type="submit" busy={busy} className="w-full">Sign in</Button>
      </form>
    </AuthPage>
  );
}
