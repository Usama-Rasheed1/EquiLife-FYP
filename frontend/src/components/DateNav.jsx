import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, IconButton } from './ui';

/** Steps back and forward through days or weeks, never past today. */
export default function DateNav({ label, unit, atEnd, onBack, onForward, onToday }) {
  return (
    <div className="flex items-center gap-1">
      <IconButton label={`Previous ${unit}`} onClick={onBack}><ChevronLeft size={20} /></IconButton>
      <span aria-live="polite" className="min-w-32 text-center font-bold">{label}</span>
      <IconButton label={`Next ${unit}`} disabled={atEnd} className="disabled:opacity-40" onClick={onForward}><ChevronRight size={20} /></IconButton>
      {!atEnd && <Button kind="quiet" small onClick={onToday}>{unit === 'day' ? 'Today' : 'This week'}</Button>}
    </div>
  );
}
