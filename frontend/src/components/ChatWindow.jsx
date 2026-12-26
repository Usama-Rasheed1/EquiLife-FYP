import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Flag, Send, Smile } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../hooks/useToast';
import { Avatar, Button, ConfirmDialog, EmptyState, ErrorState, IconButton, Loading } from './ui';

const EmojiPicker = lazy(() => import('emoji-picker-react'));
const TYPING_PAUSE_MS = 2000;
const MAX_LENGTH = 2000;

const dayLabel = (timestamp) => {
  const date = new Date(timestamp);
  const now = new Date();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};
const time = (timestamp) => new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Message({ message: m, own, reported, onReport }) {
  return (
    <li className={`flex items-end gap-2 ${own ? 'flex-row-reverse' : ''}`}>
      {!own && <Avatar name={m.sender} src={m.avatar} size="size-8" />}
      <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 sm:max-w-[65%] ${own ? 'rounded-br-sm bg-action text-white' : 'rounded-bl-sm bg-sky-soft'} ${m.pending ? 'opacity-70' : ''}`}>
        {!own && <p className="text-sm font-bold">{m.sender}</p>}
        <p className="whitespace-pre-wrap wrap-anywhere">{own && <span className="sr-only">You: </span>}{m.message}</p>
        <p className={`text-xs ${own ? 'text-right text-white' : 'text-ink-soft'}`}>{m.pending ? 'Sending…' : <time dateTime={m.timestamp}>{time(m.timestamp)}</time>}</p>
      </div>
      {!own && (reported ? <span className="pb-2 text-sm text-ink-soft">Reported</span> : <IconButton label={`Report message from ${m.sender}`} className="text-ink-soft" onClick={() => onReport(m)}><Flag size={16} /></IconButton>)}
    </li>
  );
}

function Composer({ group, chat }) {
  const { isConnected, sendMessage, startTyping, stopTyping } = chat;
  const toast = useToast();
  const [text, setText] = useState('');
  const [emoji, setEmoji] = useState(false);
  const input = useRef(null);
  const typing = useRef(null);

  const endTyping = () => {
    if (!typing.current) return;
    clearTimeout(typing.current);
    typing.current = null;
    stopTyping(group.id);
  };
  useEffect(() => () => clearTimeout(typing.current), []);

  const change = (value) => {
    setText(value);
    if (!isConnected || !value.trim()) { endTyping(); return; }
    if (!typing.current) startTyping(group.id);
    clearTimeout(typing.current);
    typing.current = setTimeout(endTyping, TYPING_PAUSE_MS);
  };

  const send = async (e) => {
    e?.preventDefault();
    const message = text.trim();
    if (!message || !isConnected) return;
    endTyping();
    setText('');
    setEmoji(false);
    const { ok, error } = await sendMessage(group.id, message);
    if (!ok) {
      toast.failed(error || 'Your message was not sent. Please try again.');
      setText((current) => current || message); // give the words back
    }
    input.current?.focus();
  };

  return (
    <form onSubmit={send} className="relative flex items-end gap-1 border-t border-line p-2 sm:p-3" onKeyDown={(e) => { if (e.key === 'Escape' && emoji) { setEmoji(false); input.current?.focus(); } }}>
      {emoji && (
        <div className="absolute bottom-full left-2 z-10 mb-2 max-w-[calc(100%-1rem)]">
          <Suspense fallback={<div className="panel"><Loading label="Loading emoji" /></div>}>
            <EmojiPicker emojiStyle="native" width="min(100%, 20rem)" height={340} previewConfig={{ showPreview: false }} onEmojiClick={({ emoji: e }) => { change(text + e); input.current?.focus(); }} />
          </Suspense>
        </div>
      )}
      <IconButton label="Emoji" aria-expanded={emoji} className="text-ink-soft" onClick={() => setEmoji(!emoji)}><Smile size={22} /></IconButton>
      <textarea
        ref={input} aria-label={`Message to ${group.id}`} placeholder="Write a message" rows={1} maxLength={MAX_LENGTH} value={text}
        className="input field-sizing-content max-h-32 flex-1 resize-none"
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
      />
      <Button type="submit" disabled={!text.trim() || !isConnected} className="px-3"><Send size={18} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Send</span></Button>
    </form>
  );
}

export default function ChatWindow({ group, chat, onBack }) {
  const { me, isConnected, connectionError, messages, status, hasMore, loadingOlder, typingUsers, loadOlder, retry } = chat;
  const toast = useToast();
  const [reported, setReported] = useState(() => new Set());
  const [reporting, setReporting] = useState(null);
  const list = useRef(null);
  const heightBefore = useRef(null);
  const lastId = messages.at(-1)?.id;
  const firstId = messages[0]?.id;

  // Follow new messages, unless the person has scrolled up to read
  const nearEnd = useRef(true);
  useLayoutEffect(() => {
    const own = messages.at(-1)?.senderId === me?.userId;
    if (nearEnd.current || own) list.current?.scrollTo(0, list.current.scrollHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a message arrives
  }, [lastId, status]);

  // Older messages are added above. Keep the same message in view.
  useLayoutEffect(() => {
    if (heightBefore.current === null) return;
    list.current.scrollTop += list.current.scrollHeight - heightBefore.current;
    heightBefore.current = null;
  }, [firstId]);

  const older = async () => {
    heightBefore.current = list.current.scrollHeight;
    try {
      await loadOlder();
    } catch (err) {
      heightBefore.current = null;
      toast.failed(err.message);
    }
  };

  const report = async () => {
    try {
      await api.post(`/api/messages/${reporting.id}/report-abuse`);
    } catch (err) {
      if (err.code !== 'ALREADY_REPORTED') throw err;
    }
    setReported((ids) => new Set(ids).add(reporting.id));
    toast.done('Message reported');
  };

  const names = typingUsers.map((u) => u.sender);
  const typing = names.length > 2 ? 'Several people are typing…' : names.length > 0 ? `${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} typing…` : '';
  return (
    <section aria-label={group.id} className="flex min-h-0 min-w-0 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-3 py-2 lg:px-5">
        <IconButton label="All groups" className="lg:hidden" onClick={onBack}><ArrowLeft size={20} /></IconButton>
        <img src={group.image} alt="" className="size-10 rounded-full object-cover" />
        <div>
          <h2 className="subheading">{group.id}</h2>
          <p role="status" className="text-sm text-ink-soft">{typing || (isConnected ? group.about : 'Connecting…')}</p>
        </div>
      </header>
      {!isConnected && connectionError && status !== 'error' && <p role="alert" className="bg-warn-soft px-5 py-2 text-warn">{connectionError}</p>}

      <div
        ref={list} tabIndex={0} role="region" aria-label="Messages" className="flex-1 overflow-y-auto px-3 py-4 -outline-offset-3 lg:px-5"
        onScroll={(e) => { const el = e.currentTarget; nearEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; }}
      >
        {status === 'error' && <ErrorState error={connectionError || 'The messages could not be loaded.'} onRetry={retry} />}
        {status === 'loading' && messages.length === 0 && <Loading label="Loading messages" lines={6} />}
        {status === 'ready' && messages.length === 0 && <EmptyState title="No messages yet">Say hello and start the conversation.</EmptyState>}
        {hasMore && <div className="mb-4 text-center"><Button kind="quiet" small busy={loadingOlder} onClick={older}>Show earlier messages</Button></div>}
        <ol role="log" className="space-y-3">
          {messages.map((m, i) => {
            const day = dayLabel(m.timestamp);
            return [
              (i === 0 || day !== dayLabel(messages[i - 1].timestamp)) && <li key={`day-${m.id}`} className="py-1 text-center text-sm text-ink-soft">{day}</li>,
              <Message key={m.id} message={m} own={m.senderId === me?.userId} reported={reported.has(m.id)} onReport={setReporting} />,
            ];
          })}
        </ol>
      </div>

      <Composer group={group} chat={chat} />
      <ConfirmDialog open={Boolean(reporting)} onClose={() => setReporting(null)} title="Report this message?" confirmLabel="Report message" onConfirm={report}>
        <p>A moderator will look at it. {reporting?.sender} will not be told who reported it.</p>
        <blockquote className="mt-3 border-l-4 border-line pl-3 wrap-anywhere">{reporting?.message}</blockquote>
      </ConfirmDialog>
    </section>
  );
}
