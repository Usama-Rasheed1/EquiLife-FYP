import { useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { deleteUser, getUsers, verifyUser } from '../../services/adminService';
import AdminTable from '../../components/AdminTable';
import { Badge, Button, ConfirmDialog, PageHeader } from '../../components/ui';

const COLUMNS = [
  ['Name', (u) => <span className="font-bold">{u.fullName || 'No name'}</span>],
  ['Email', (u) => u.email],
  ['Joined', (u) => new Date(u.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })],
  ['Email check', (u) => (u.isVerified ? <Badge kind="good">Verified</Badge> : <Badge kind="warn">Not verified</Badge>)],
];

export default function Users() {
  const toast = useToast();
  const [target, setTarget] = useState(null); // { user, action }
  const [version, setVersion] = useState(0);
  const verifying = target?.action === 'verify';
  const name = target?.user.fullName || target?.user.email;

  const confirm = async () => {
    await (verifying ? verifyUser : deleteUser)(target.user._id);
    toast.done(verifying ? 'User verified' : 'User deleted');
    setVersion(version + 1);
  };
  return (
    <>
      <PageHeader title="Users">People who use EquiLife. Their health entries are not shown to admins.</PageHeader>
      <AdminTable
        label="Users" noun="users" searchable empty="No users yet" load={getUsers} columns={COLUMNS} version={version}
        actions={(user) => (
          <>
            {!user.isVerified && <Button kind="quiet" small aria-label={`Verify ${user.email}`} onClick={() => setTarget({ user, action: 'verify' })}>Verify</Button>}
            <Button kind="danger-quiet" small aria-label={`Delete ${user.email}`} onClick={() => setTarget({ user, action: 'delete' })}>Delete</Button>
          </>
        )}
      />
      <ConfirmDialog open={Boolean(target)} onClose={() => setTarget(null)} onConfirm={confirm} danger={!verifying} title={verifying ? `Verify ${name}?` : `Delete ${name}?`} confirmLabel={verifying ? 'Verify user' : 'Delete user'}>
        {verifying ? 'They can then sign in without confirming their email.' : 'This deletes the account with all check-ins, meals, workouts and goals. Their chat messages stay, shown as “Deleted user”. You cannot undo this.'}
      </ConfirmDialog>
    </>
  );
}
