/** The building blocks every screen uses. See DESIGN.md. */
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Minus, Plus, X } from 'lucide-react';

const cx = (...parts) => parts.filter(Boolean).join(' ');

/** kind: primary, secondary, quiet, danger, danger-quiet. While `busy`, it cannot be pressed twice. */
export function Button({ kind = 'primary', small, busy, disabled, className, type = 'button', children, ...rest }) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={cx('btn', `btn-${kind}`, small && 'btn-small', className)} {...rest}>
      {busy && <Spinner />}
      {children}
    </button>
  );
}

export const ButtonLink = ({ kind = 'primary', small, className, ...rest }) => (
  <Link className={cx('btn', `btn-${kind}`, small && 'btn-small', className)} {...rest} />
);

export const IconButton = ({ label, className, type = 'button', children, ...rest }) => (
  <button type={type} aria-label={label} title={label} className={cx('icon-btn', className)} {...rest}>
    {children}
  </button>
);

export const Spinner = () => (
  <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent" />
);

/** A labelled control. `as` can be input, select or textarea. */
export function Field({ label, hint, error, as: Control = 'input', className, children, ...rest }) {
  const id = useId();
  const described = cx(error && `${id}-error`, hint && `${id}-hint`) || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-bold">{label}</label>
      <Control id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={described} {...rest}>
        {children}
      </Control>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-sm font-bold text-bad">{error}</p>}
    </div>
  );
}

export function PasswordField({ label, hint, error, className, ...rest }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const described = cx(error && `${id}-error`, hint && `${id}-hint`) || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-bold">{label}</label>
      <div className="relative">
        <input id={id} type={shown ? 'text' : 'password'} className="input pr-12" aria-invalid={error ? true : undefined} aria-describedby={described} {...rest} />
        <button type="button" className="icon-btn absolute right-0 top-0 text-ink-soft" aria-label={shown ? 'Hide password' : 'Show password'} onClick={() => setShown(!shown)}>
          {shown ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-sm font-bold text-bad">{error}</p>}
    </div>
  );
}

/**
 * A number with minus and plus buttons. Calls `onCommit` once the person stops
 * changing it, and goes back to `value` if saving fails.
 */
export function Stepper({ label, value, min = 1, max = 10000, step = 1, unit, onCommit }) {
  const [draft, setDraft] = useState(String(value));
  const timer = useRef(null);
  const saved = useRef(value);
  const unsaved = useRef(null); // saves the last change if the person leaves the page straight away

  useEffect(() => { saved.current = value; setDraft(String(value)); }, [value]);
  useEffect(() => () => { clearTimeout(timer.current); unsaved.current?.(); }, []);

  const commit = async (text) => {
    clearTimeout(timer.current);
    unsaved.current = null;
    const next = Number(text);
    if (!text || Number.isNaN(next) || next < min || next > max) { setDraft(String(saved.current)); return; }
    if (next === saved.current) return;
    if ((await onCommit(next)) === false) setDraft(String(saved.current));
  };
  const change = (by) => {
    const next = String(Math.min(max, Math.max(min, Math.round((Number(draft || 0) + by) * 100) / 100)));
    setDraft(next);
    clearTimeout(timer.current);
    unsaved.current = () => { if (Number(next) !== saved.current) onCommit(Number(next)); };
    timer.current = setTimeout(() => commit(next), 600);
  };

  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-control border border-edge bg-surface">
      <IconButton label={`Less: ${label}`} disabled={Number(draft) <= min} className="disabled:opacity-40" onClick={() => change(-step)}><Minus size={16} /></IconButton>
      <input
        type="number" inputMode="decimal" aria-label={unit ? `${label}, ${unit}` : label} value={draft} min={min} max={max} step="any"
        className="w-14 bg-transparent text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        onChange={(e) => { clearTimeout(timer.current); unsaved.current = null; setDraft(e.target.value); }}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(e.currentTarget.value); } }}
      />
      {unit && <span aria-hidden="true" className="pr-1 text-sm text-ink-soft">{unit}</span>}
      <IconButton label={`More: ${label}`} disabled={Number(draft) >= max} className="disabled:opacity-40" onClick={() => change(step)}><Plus size={16} /></IconButton>
    </div>
  );
}

/** A modal window. The browser keeps the focus inside it and gives it back on closing. */
export function Dialog({ open, onClose, title, children, wide, locked }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return undefined;
    dialog.showModal();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
    };
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cx('w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] rounded-panel bg-surface shadow-float animate-rise', wide ? 'max-w-3xl' : 'max-w-lg')}
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); if (!locked) onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current && !locked) onClose(); }}
    >
      <div className="p-5 sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl font-bold">{title}</h2>
          <IconButton label="Close" disabled={locked} onClick={onClose} className="-mr-2 -mt-1.5 text-ink-soft"><X size={22} /></IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}

/** Asks before something that cannot be undone. `onConfirm` may return a promise; errors stay in the window. */
export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirmLabel, danger = true }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (open) setError(''); }, [open]);

  const confirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title={title} locked={busy}>
      <div className="text-ink-soft">{children}</div>
      {error && <Notice kind="bad" className="mt-4">{error}</Notice>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button kind="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button kind={danger ? 'danger' : 'primary'} busy={busy} onClick={confirm}>{confirmLabel}</Button>
      </div>
    </Dialog>
  );
}

const NOTICE = { info: 'bg-sky-soft text-ink', good: 'bg-good-soft text-good', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad' };

/** A message inside the page. Problems are read out by screen readers at once. */
export const Notice = ({ kind = 'info', className, children }) => (
  <div role={kind === 'bad' ? 'alert' : 'status'} className={cx('rounded-control px-4 py-3', NOTICE[kind], className)}>{children}</div>
);

export const Badge = ({ kind = 'info', children }) => (
  <span className={cx('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-bold', NOTICE[kind])}>{children}</span>
);

/** Grey shapes in place of content that is on its way. */
export const Loading = ({ label = 'Loading', lines = 3, className }) => (
  <div role="status" className={cx('space-y-3', className)}>
    <span className="sr-only">{label}…</span>
    {Array.from({ length: lines }, (_, i) => (
      <div key={i} aria-hidden="true" className="h-5 animate-pulse rounded-full bg-sky-soft" style={{ width: `${[92, 74, 83, 60][i % 4]}%` }} />
    ))}
  </div>
);

export const ErrorState = ({ error, onRetry, className }) => (
  <div role="alert" className={cx('rounded-control bg-bad-soft px-4 py-3', className)}>
    <p className="text-bad">{error?.message || String(error)}</p>
    {onRetry && <Button kind="secondary" small className="mt-3" onClick={onRetry}>Try again</Button>}
  </div>
);

export const EmptyState = ({ title, children, action }) => (
  <div className="py-6">
    <p className="font-bold">{title}</p>
    {children && <p className="mt-1 max-w-prose text-ink-soft">{children}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/** Shows loading, failure or the content for the result of `useLoad`. */
export function Loaded({ state, label, lines, children }) {
  if (state.data !== undefined) {
    return (
      <>
        {state.error && <ErrorState error={state.error} onRetry={state.reload} className="mb-4" />}
        {children(state.data)}
      </>
    );
  }
  if (state.error) return <ErrorState error={state.error} onRetry={state.reload} />;
  return <Loading label={label} lines={lines} />;
}

const TONES = { action: 'bg-action', mind: 'bg-mind', body: 'bg-body', food: 'bg-food' };
const TRACKS = { action: 'bg-sky-soft', mind: 'bg-mind-soft', body: 'bg-body-soft', food: 'bg-food-soft' };

/** How far along something is. */
export function Meter({ label, value, max = 100, text, tone = 'action' }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(max, Math.max(0, value))} aria-valuetext={text} className={cx('h-2.5 overflow-hidden rounded-full', TRACKS[tone])}>
      <div className={cx('h-full rounded-full transition-[width] duration-300', TONES[tone])} style={{ width: `${percent}%` }} />
    </div>
  );
}

export const PageHeader = ({ title, children, action }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <title>{`${title} | EquiLife`}</title>
    <div>
      <h1 className="title">{title}</h1>
      {children && <p className="mt-1 max-w-prose text-ink-soft">{children}</p>}
    </div>
    {action}
  </header>
);

export function Pagination({ page, pages, total, noun, onPage }) {
  const count = `${total} ${total === 1 ? noun.replace(/s$/, '') : noun}`;
  if (pages <= 1) return <p className="mt-4 text-sm text-ink-soft">{count}</p>;
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-soft">Page {page} of {pages}, {count}</p>
      <div className="flex gap-2">
        <Button kind="secondary" small disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <Button kind="secondary" small disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </nav>
  );
}

/** A person's photo, or their initials. */
export function Avatar({ name, src, size = 'size-10' }) {
  const [failed, setFailed] = useState(null);
  // The API sends these paths when there is no photo
  const photo = src && !/^\/user2?\.(jpg|png)$/.test(src) && src !== failed ? src : null;
  const initials = (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return photo ? (
    <img src={photo} alt="" className={cx(size, 'shrink-0 rounded-full object-cover')} onError={() => setFailed(photo)} />
  ) : (
    <span aria-hidden="true" className={cx(size, 'grid shrink-0 place-items-center rounded-full bg-sky-soft text-sm font-bold text-action-strong')}>{initials}</span>
  );
}
