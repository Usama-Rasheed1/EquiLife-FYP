import { useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { deleteMessage, getReportedMessages } from '../../services/adminService';
import AdminTable from '../../components/AdminTable';
import { Badge, Button, ConfirmDialog, PageHeader } from '../../components/ui';

const level = (count) => (count >= 6 ? ['bad', 'high'] : count >= 3 ? ['warn', 'medium'] : ['info', 'low']);
const COLUMNS = [
  ['Message', (m) => <span className="block max-w-prose whitespace-pre-wrap">{m.content}</span>],
  ['From', (m) => (m.sender ? <><span className="font-bold">{m.sender.fullName}</span><span className="block text-sm text-ink-soft">{m.sender.email}</span></> : 'Deleted user')],
  ['Group', (m) => m.groupName],
  ['Reports', (m) => { const [kind, word] = level(m.abuseCount); return <Badge kind={kind}>{m.abuseCount}, {word}</Badge>; }],
];

export default function CommunityAbuse() {
  const toast = useToast();
  const [target, setTarget] = useState(null);
  const [version, setVersion] = useState(0);
  const confirm = async () => {
    try {
      await deleteMessage(target._id);
    } catch (err) {
      if (err.status !== 404) throw err; // another admin was faster
    }
    toast.done('Message deleted');
    setVersion(version + 1);
  };
  return (
    <>
      <PageHeader title="Reported messages">Messages that people in the community have reported, most reports first.</PageHeader>
      <AdminTable
        label="Reported messages" noun="messages" empty="Nothing has been reported" load={getReportedMessages} columns={COLUMNS} version={version}
        actions={(m) => <Button kind="danger-quiet" small aria-label={`Delete message from ${m.sender?.fullName || 'deleted user'}`} onClick={() => setTarget(m)}>Delete</Button>}
      />
      <ConfirmDialog open={Boolean(target)} onClose={() => setTarget(null)} onConfirm={confirm} title="Delete this message?" confirmLabel="Delete message">
        <p>It disappears for everyone at once. You cannot undo this.</p>
        <blockquote className="mt-3 border-l-4 border-line pl-3 wrap-anywhere">{target?.content}</blockquote>
      </ConfirmDialog>
    </>
  );
}
