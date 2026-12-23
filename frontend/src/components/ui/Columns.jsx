const TONES = { action: 'bg-action', mind: 'bg-mind', body: 'bg-body', food: 'bg-food' };

/** A small column chart. Every column has its value written on top, so nothing depends on hovering. */
export default function Columns({ label, items, max, tone = 'action' }) {
  return (
    <ol aria-label={label} className="flex h-48 items-stretch gap-2">
      {items.map(({ name, short, value, text }) => (
        <li key={name} className="flex min-w-0 flex-1 flex-col items-center text-center">
          <span className="flex w-full flex-1 flex-col items-center justify-end border-b border-line">
            <span className="mb-1 text-sm font-bold tabular-nums">{value ? text ?? value : <span className="font-normal text-ink-soft">{text ?? 'None'}</span>}</span>
            <span aria-hidden="true" className={`w-6 rounded-t ${TONES[tone]}`} style={{ height: value ? `max(3px, ${(value / max) * 75}%)` : 0 }} />
          </span>
          <span className="mt-1.5 text-sm text-ink-soft"><span className="sr-only">{name}</span><span aria-hidden="true">{short || name}</span></span>
        </li>
      ))}
    </ol>
  );
}
