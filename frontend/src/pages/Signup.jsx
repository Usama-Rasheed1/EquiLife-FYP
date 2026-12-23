import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthPage from '../components/public/AuthPage';
import OTPVerification from '../components/OTPVerification';
import { Button, Field, Notice, PasswordField } from '../components/ui';
import { homeFor } from '../lib/roles';
import authService from '../services/authService';

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', again: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const set = (name) => ({ required: true, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.again) { setError('The two passwords are different.'); return; }
    setBusy(true);
    try {
      await authService.register(form.fullName, form.email, form.password);
      setVerifying(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (verifying) return <OTPVerification email={form.email} verifyFunc={(email, otp) => authService.verifyEmailOTP(email, otp, form.password)} onSuccess={(res) => navigate(homeFor(res.role), { replace: true })} onBack={() => setVerifying(false)} backLabel="Use a different email" />;
  return (
    <AuthPage title="Create your account" intro="It is free. We will email you a code to check that the address is yours." footer={<>Already have an account? <Link className="link" to="/signin">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" autoComplete="name" maxLength={80} hint="Other people see this name in the community." {...set('fullName')} />
        <Field label="Email" type="email" autoComplete="email" {...set('email')} />
        <PasswordField label="Password" autoComplete="new-password" minLength={8} hint="At least 8 characters." {...set('password')} />
        <PasswordField label="Password again" autoComplete="new-password" {...set('again')} />
        {error && <Notice kind="bad">{error}</Notice>}
        <Button type="submit" busy={busy} className="w-full">Create account</Button>
      </form>
    </AuthPage>
  );
}
