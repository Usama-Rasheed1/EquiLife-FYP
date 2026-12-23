import { useState } from 'react';
import { createCustomExercise } from '../services/fitnessService';
import { WEEKDAYS } from '../lib/dates';
import { Button, Dialog, Field, Loaded, Notice } from './ui';

const OWN = 'own';
const GROUPS = [
  ['Your own', (e) => e.model === 'ExerciseCustom'],
  ['Counted in minutes', (e) => e.model !== 'ExerciseCustom' && e.type === 'continuous'],
  ['Counted in reps', (e) => e.model !== 'ExerciseCustom' && e.type === 'discrete'],
];

function Form({ exercises, day, log, onDay, onSave, onCreated }) {
  const current = log && exercises.find((e) => e._id === (log.exerciseId?._id || log.exerciseId));
  const [choice, setChoice] = useState(current?._id || '');
  const [amount, setAmount] = useState(String(log?.duration || log?.reps || ''));
  const [own, setOwn] = useState({ name: '', type: 'continuous', rate: '', intensity: 'moderate' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isOwn = choice === OWN;
  const exercise = isOwn ? own : exercises.find((e) => e._id === choice);
  const timed = exercise?.type === 'continuous';
  const rate = Number(isOwn ? own.rate : timed ? exercise?.caloriesPerMinute : exercise?.caloriesPerRep) || 0;
  const estimate = Math.round(rate * Number(amount || 0));
  const set = (name) => ({ value: own[name], onChange: (e) => setOwn({ ...own, [name]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      let chosen = exercise;
      if (isOwn) {
        const created = await createCustomExercise({ name: own.name, type: own.type, intensity: own.intensity, [timed ? 'caloriesPerMinute' : 'caloriesPerRep']: Number(own.rate) });
        chosen = { ...created, model: 'ExerciseCustom' };
        // Kept in the list, so trying again does not create it twice
        onCreated(chosen);
        setChoice(chosen._id);
      }
      await onSave({ exercise: chosen, amount: Number(amount) });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {!log && (
        <Field label="Day" as="select" value={day} onChange={(e) => onDay(e.target.value)}>
          {WEEKDAYS.map((d) => <option key={d}>{d}</option>)}
        </Field>
      )}
      <Field label="Exercise" as="select" required value={choice} onChange={(e) => setChoice(e.target.value)}>
        <option value="">Choose an exercise</option>
        <option value={OWN}>Add my own exercise</option>
        {GROUPS.map(([label, belongs]) => {
          const list = exercises.filter(belongs);
          return list.length > 0 && <optgroup key={label} label={label}>{list.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}</optgroup>;
        })}
      </Field>
      {isOwn && (
        <div className="space-y-4 border-l-4 border-body pl-4">
          <Field label="Name" required maxLength={100} {...set('name')} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Counted in" as="select" {...set('type')}><option value="continuous">Minutes</option><option value="discrete">Reps</option></Field>
            <Field label={timed ? 'Calories per minute' : 'Calories per rep'} type="number" inputMode="decimal" required min="0.01" max="100" step="any" {...set('rate')} />
            <Field label="Intensity" as="select" {...set('intensity')}><option value="low">Low</option><option value="moderate">Moderate</option><option value="high">High</option></Field>
          </div>
        </div>
      )}
      {exercise && (
        <Field
          label={timed ? 'Minutes' : 'Reps'} type="number" inputMode="decimal" required min="1" max={timed ? 1440 : 10000} step="any"
          value={amount} onChange={(e) => setAmount(e.target.value)} hint={estimate > 0 ? `About ${estimate.toLocaleString('en')} kcal` : undefined}
        />
      )}
      {error && <Notice kind="bad">{error}</Notice>}
      <div className="flex justify-end pt-2"><Button type="submit" busy={busy} disabled={!exercise}>{log ? 'Save change' : 'Log exercise'}</Button></div>
    </form>
  );
}

/** Logs an exercise, or swaps the one in `log` for another. */
export default function ExerciseDialog({ day, log, state, onDay, onClose, onSave }) {
  return (
    <Dialog open onClose={onClose} title={log ? 'Change exercise' : 'Log exercise'}>
      <Loaded state={state} label="Loading exercises">
        {(exercises) => <Form exercises={exercises} day={day} log={log} onDay={onDay} onSave={onSave} onCreated={(e) => state.setData((list) => [e, ...list])} />}
      </Loaded>
    </Dialog>
  );
}
