import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { api } from '../lib/api';
import useLoad from '../hooks/useLoad';
import { useToast } from '../hooks/useToast';
import { Button, IconButton, Loaded } from './ui';

const PAGES = { open_fitness: '/dashboard/fitness', open_assessment: '/dashboard/assessment', open_nutrition: '/dashboard/nutrition' };
const PAGE_SIZE = 10;

const load = (page) => api.get('/api/notifications', { page, limit: PAGE_SIZE });

export default function Notifications({ align, onOpenSettings }) {
  const [open, setOpen] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const box = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();
  const state = useLoad(() => load(1));
  const { data, setData } = state;
  const unread = data?.unreadCount || 0;

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const escape = (e) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('mousedown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  const toggle = () => {
    if (!open) state.reload();
    setOpen(!open);
  };

  const choose = (note) => {
    if (!note.isRead) {
      setData((d) => ({ ...d, unreadCount: Math.max(0, d.unreadCount - 1), notifications: d.notifications.map((n) => (n._id === note._id ? { ...n, isRead: true } : n)) }));
      api.post(`/api/notifications/${note._id}/read`).catch(() => {}); // it simply stays unread
    }
    const action = note.action?.name;
    if (action === 'open_settings') { setOpen(false); onOpenSettings(); }
    if (PAGES[action]) { setOpen(false); navigate(PAGES[action]); }
  };

  const more = async () => {
    setLoadingMore(true);
    try {
      const next = await load(Math.floor(data.notifications.length / PAGE_SIZE) + 1);
      setData((d) => {
        const known = new Set(d.notifications.map((n) => n._id));
        return { ...next, notifications: [...d.notifications, ...next.notifications.filter((n) => !known.has(n._id))] };
      });
    } catch (err) {
      toast.failed(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div ref={box} className="relative">
      <IconButton label={unread ? `Notifications, ${unread} unread` : 'Notifications'} aria-expanded={open} onClick={toggle} className="relative">
        <Bell size={21} />
        {unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 min-w-5 rounded-full bg-bad px-1 text-center text-xs font-bold leading-5 text-white">{unread > 9 ? '9+' : unread}</span>}
      </IconButton>
      {open && (
        <section aria-label="Notifications" className={`${align === 'left' ? 'fixed left-52 top-14' : 'fixed inset-x-4 top-16 sm:left-auto'} z-40 max-h-[70dvh] animate-rise overflow-y-auto rounded-panel border border-line bg-surface shadow-float sm:w-96`}>
          <h2 className="subheading px-5 pb-2 pt-4">Notifications</h2>
          <div className="px-2 pb-3">
            <Loaded state={state} label="Loading notifications">
              {({ notifications, pagination }) => (notifications.length === 0 ? (
                <p className="px-3 pb-2 text-ink-soft">Nothing new. Reminders will show up here.</p>
              ) : (
                <>
                  <ul>
                    {notifications.map((note) => (
                      <li key={note._id}>
                        <button type="button" onClick={() => choose(note)} className="flex w-full gap-3 rounded-control px-3 py-2.5 text-left hover:bg-page">
                          <span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${note.isRead ? 'bg-transparent' : 'bg-action'}`} />
                          <span>
                            <span className={`block ${note.isRead ? '' : 'font-bold'}`}>{note.title}{!note.isRead && <span className="sr-only"> (unread)</span>}</span>
                            <span className="block text-sm text-ink-soft">{note.message}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {notifications.length < pagination.total && <Button kind="quiet" small busy={loadingMore} className="ml-3 mt-1" onClick={more}>Show older</Button>}
                </>
              ))}
            </Loaded>
          </div>
        </section>
      )}
    </div>
  );
}
