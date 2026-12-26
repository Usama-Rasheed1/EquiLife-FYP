import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import authService from '../services/authService';
import { resizePhoto } from '../lib/photo';
import { replaceToken } from '../lib/session';
import { today } from '../lib/dates';
import { setProfile } from '../store/userSlice';
import { useToast } from '../hooks/useToast';
import { Avatar, Button, Dialog, Field, Notice, PasswordField } from './ui';

const fieldErrors = (err) => Object.fromEntries((err.data?.errors || []).map((e) => [e.field, e.message]));

function ProfileForm({ profile, onSaved }) {
  const dispatch = useDispatch();
  const [form, setForm] = useState({
    fullName: profile.fullName || '',
    gender: profile.gender || '',
    dob: profile.dob ? profile.dob.slice(0, 10) : '',
    heightCm: profile.heightCm ?? '',
    weightKg: profile.weightKg ?? '',
  });
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const set = (name) => ({ name, value: form[name], error: errors[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  const choosePhoto = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) { setError('Choose a picture file.'); return; }
    try {
      setPhoto(await resizePhoto(file));
    } catch {
      setError('That picture could not be read. Try a JPEG or PNG.');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      const user = await authService.updateProfile({ ...form, ...(photo && { profilePhoto: photo }) });
      dispatch(setProfile(user));
      onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={form.fullName} src={photo || profile.profilePhoto} size="size-16" />
        <label className="btn btn-secondary btn-small focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-action">
          Choose a photo
          <input type="file" accept="image/*" className="sr-only" onChange={choosePhoto} />
        </label>
      </div>
      <Field label="Full name" autoComplete="name" required maxLength={80} {...set('fullName')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date of birth" type="date" autoComplete="bday" min="1900-01-01" max={today()} {...set('dob')} />
        <Field label="Gender" as="select" hint="Used to estimate your calorie needs." {...set('gender')}>
          <option value="">Not set</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
        </Field>
        <Field label="Height (cm)" type="number" inputMode="decimal" min="50" max="272" step="any" {...set('heightCm')} />
        <Field label="Weight (kg)" type="number" inputMode="decimal" min="20" max="500" step="any" {...set('weightKg')} />
      </div>
      {error && <Notice kind="bad">{error}</Notice>}
      <Button type="submit" busy={busy}>Save profile</Button>
    </form>
  );
}

function PasswordForm({ onSaved }) {
  const [form, setForm] = useState({ current: '', next: '', again: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (name) => ({ value: form[name], required: true, onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (form.next !== form.again) { setError('The two new passwords are different.'); return; }
    setBusy(true);
    try {
      const { accessToken } = await authService.changePassword(form.current, form.next);
      replaceToken(accessToken);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4 pt-4">
      <PasswordField label="Current password" autoComplete="current-password" {...set('current')} />
      <PasswordField label="New password" autoComplete="new-password" minLength={8} hint="At least 8 characters." {...set('next')} />
      <PasswordField label="New password again" autoComplete="new-password" {...set('again')} />
      {error && <Notice kind="bad">{error}</Notice>}
      <Button type="submit" busy={busy}>Change password</Button>
      <p className="text-sm text-ink-soft">This signs you out on your other devices.</p>
    </form>
  );
}

export default function ProfileSettingsModal({ isOpen, onClose }) {
  const profile = useSelector((s) => s.user.profile);
  const toast = useToast();
  const [passwordOpen, setPasswordOpen] = useState(false);
  useEffect(() => { if (isOpen) setPasswordOpen(false); }, [isOpen]);

  const done = (text) => () => { toast.done(text); onClose(); };
  return (
    <Dialog open={isOpen && Boolean(profile)} onClose={onClose} title="Settings">
      <ProfileForm profile={profile} onSaved={done('Profile saved')} />
      <div className="mt-6 border-t border-line pt-4">
        <Button kind="quiet" className="-ml-4" aria-expanded={passwordOpen} onClick={() => setPasswordOpen(!passwordOpen)}>Change password</Button>
        {passwordOpen && <PasswordForm onSaved={done('Password changed')} />}
      </div>
    </Dialog>
  );
}
