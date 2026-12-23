import { useCallback, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { ToastContext } from '../../hooks/useToast';

/** Short messages that confirm an action. Problems stay longer. */
export default function Toasts({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const remove = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const toast = useMemo(() => {
    const show = (kind, ms) => (text) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, kind, text }]);
      setTimeout(() => remove(id), ms);
    };
    return { done: show('good', 5000), failed: show('bad', 9000) };
  }, [remove]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-16 z-50 flex flex-col items-center gap-2 lg:bottom-6 lg:top-auto">
        {toasts.map(({ id, kind, text }) => (
          <div key={id} className="on-dark pointer-events-auto flex max-w-md animate-rise items-center gap-3 rounded-control bg-ink py-1 pl-4 pr-1 text-white shadow-float">
            {kind === 'good' ? <CircleCheck size={20} className="shrink-0 text-sky" aria-hidden="true" /> : <CircleAlert size={20} className="shrink-0 text-[#ffb4ab]" aria-label="Problem" />}
            <p className="py-2">{text}</p>
            <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => remove(id)}><X size={18} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
