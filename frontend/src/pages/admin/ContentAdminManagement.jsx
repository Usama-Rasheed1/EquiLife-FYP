import { useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { createAdmin, deleteAdmin, getAdmins } from '../../services/adminService';
import AdminTable from '../../components/AdminTable';
import { Button, ConfirmDialog, Dialog, Field, Notice, PageHeader, PasswordField } from '../../components/ui';

const COLUMNS = [
  ['Name', (a) => <span className="font-bold">{a.fullName || 'No name'}</span>],
  ['Email', (a) => a.email],
  ['Added', (a) => new Date(a.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })],
];

function NewAdmin({ onClose, onCreated }) {
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (name) => ({ required: true, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createAdmin(form);
      onCreated();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog open onClose={onClose} title="Add an admin" locked={busy}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" autoComplete="off" maxLength={80} {...set('fullName')} />
        <Field label="Email" type="email" autoComplete="off" {...set('email')} />
        <PasswordField label="First password" autoComplete="new-password" minLength={8} hint="At least 8 characters. Ask them to change it after signing in." {...set('password')} />
        {error && <Notice kind="bad">{error}</Notice>}
        <div className="flex justify-end"><Button type="submit" busy={busy}>Add admin</Button></div>
      </form>
    </Dialog>
  );
}

export default function ContentAdminManagement() {
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [target, setTarget] = useState(null);
  const [version, setVersion] = useState(0);
  return (
    <>
      <PageHeader title="Admins" action={<Button onClick={() => setAdding(true)}>Add an admin</Button>}>Admins can manage users and reported messages.</PageHeader>
      <AdminTable
        label="Admins" noun="admins" searchable empty="No admins yet" load={getAdmins} columns={COLUMNS} version={version}
        actions={(a) => <Button kind="danger-quiet" small aria-label={`Delete ${a.email}`} onClick={() => setTarget(a)}>Delete</Button>}
      />
      {adding && <NewAdmin onClose={() => setAdding(false)} onCreated={() => { setAdding(false); toast.done('Admin added'); setVersion(version + 1); }} />}
      <ConfirmDialog
        open={Boolean(target)} onClose={() => setTarget(null)} title={`Delete ${target?.fullName || target?.email}?`} confirmLabel="Delete admin"
        onConfirm={async () => { await deleteAdmin(target._id); toast.done('Admin deleted'); setVersion(version + 1); }}
      >
        They are signed out at once and lose access. You cannot undo this.
      </ConfirmDialog>
    </>
  );
}
