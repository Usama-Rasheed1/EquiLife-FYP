import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthPage from '../components/public/AuthPage';
import { Button, Field, Notice } from '../components/ui';
import authService from '../services/authService';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authService.requestPasswordReset(email);
      navigate('/forgot-password/verify-otp', { state: { email } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthPage title="Reset your password" intro="Enter the email of your account and we will send you a code." footer={<Link className="link" to="/signin">Back to sign in</Link>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {error && <Notice kind="bad">{error}</Notice>}
        <Button type="submit" busy={busy} className="w-full">Send code</Button>
      </form>
    </AuthPage>
  );
}
