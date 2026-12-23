import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthPage from '../components/public/AuthPage';
import OTPVerification from '../components/OTPVerification';
import { Button, Notice, PasswordField } from '../components/ui';
import authService from '../services/authService';

export default function ForgotPasswordVerify() {
  const email = useLocation().state?.email;
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== again) { setError('The two passwords are different.'); return; }
    setBusy(true);
    try {
      await authService.resetPassword(email, code, password);
      navigate('/signin?reset=1', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!email) return <Navigate to="/forgot-password" replace />;
  if (!code) {
    return (
      <OTPVerification
        email={email} expectToken={false} submitLabel="Continue" backLabel="Use a different email"
        sentence="If this address has an account, a six-digit code is on its way to"
        verifyFunc={authService.verifyResetOTP} resendFunc={authService.requestPasswordReset}
        onSuccess={(_, otp) => setCode(otp)} onBack={() => navigate('/forgot-password')}
      />
    );
  }
  return (
    <AuthPage title="Choose a new password" intro="This signs you out everywhere else.">
      <form onSubmit={submit} className="space-y-4">
        <PasswordField label="New password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." value={password} onChange={(e) => setPassword(e.target.value)} />
        <PasswordField label="New password again" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} />
        {error && <Notice kind="bad">{error}</Notice>}
        <Button type="submit" busy={busy} className="w-full">Save new password</Button>
        {error && <Button kind="quiet" onClick={() => { setCode(''); setError(''); }}>Enter a new code</Button>}
      </form>
    </AuthPage>
  );
}
