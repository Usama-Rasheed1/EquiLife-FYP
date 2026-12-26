import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Plus, Trash2 } from 'lucide-react';
import useLoad from '../hooks/useLoad';
import { useToast } from '../hooks/useToast';
import { addDays, readable, startOfWeek, toDay, WEEKDAYS, weekdayOf } from '../lib/dates';
import { addExerciseLog, deleteExerciseLog, getCustomExercises, getExerciseLogsByWeek, getPredefinedExercises, updateExerciseLog } from '../services/fitnessService';
import ExerciseDialog from '../components/ExerciseDialog';
import DateNav from '../components/DateNav';
import Columns from '../components/ui/Columns';
import { Button, ButtonLink, ErrorState, IconButton, Loaded, PageHeader, Stepper } from '../components/ui';

const burned = (logs) => Math.round(logs.reduce((sum, log) => sum + (log.caloriesBurned || 0), 0));
const typeOf = (log) => log.exerciseId?.type || log.type;
const nameOf = (log) => log.exerciseId?.name || log.name || 'Removed exercise';

function LogRow({ log, onAmount, onChange, onRemove }) {
  const timed = typeOf(log) === 'continuous';
  const name = nameOf(log);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
      <div className="min-w-40 flex-1">
        <p>{name}</p>
        <p className="text-sm text-ink-soft">{Math.round(log.caloriesBurned)} kcal{log.exerciseModel === 'ExerciseCustom' && ', your own exercise'}</p>
      </div>
      <Stepper label={name} unit={timed ? 'min' : 'reps'} value={(timed ? log.duration : log.reps) || 1} max={timed ? 1440 : 10000} step={timed ? 5 : 1} onCommit={(n) => onAmount(log, timed ? { duration: n } : { reps: n })} />
      <div className="flex">
        <Button kind="quiet" small aria-label={`Change ${name}`} onClick={() => onChange(log)}>Change</Button>
        <IconButton label={`Remove ${name}`} className="text-bad" onClick={() => onRemove(log)}><Trash2 size={18} /></IconButton>
      </div>
    </li>
  );
}

export default function Fitness() {
  const profile = useSelector((s) => s.user.profile);
  const toast = useToast();
  const thisWeek = toDay(startOfWeek());
  const [monday, setMonday] = useState(thisWeek);
  const [dialog, setDialog] = useState(null); // { day, log? }
  const week = useLoad(() => getExerciseLogsByWeek(monday), monday);
  const exercises = useLoad(async () => {
    const [builtIn, own] = await Promise.all([getPredefinedExercises(), getCustomExercises()]);
    return [...own.map((e) => ({ ...e, model: 'ExerciseCustom' })), ...builtIn.map((e) => ({ ...e, model: 'ExercisePredefined' }))];
  });

  /** Runs a change, then loads the week again. Returns false if it failed. */
  const attempt = async (action, message) => {
    try {
      await action();
      if (message) toast.done(message);
      return true;
    } catch (err) {
      toast.failed(err.message);
      return false;
    } finally {
      week.reload();
    }
  };

  const save = async ({ exercise, amount }) => {
    const { day, log } = dialog;
    const amounts = exercise.type === 'continuous' ? { duration: amount } : { reps: amount };
    if (log && (log.exerciseId?._id || log.exerciseId) === exercise._id) await updateExerciseLog(log._id, amounts);
    else {
      await addExerciseLog({ exerciseId: exercise._id, exerciseModel: exercise.model, day, date: monday, ...amounts });
      if (log) await deleteExerciseLog(log._id);
    }
    toast.done(log ? 'Exercise changed' : `${exercise.name} added to ${day}`);
    setDialog(null);
    week.reload();
  };

  const todayName = monday === thisWeek ? weekdayOf() : null;
  return (
    <>
      <PageHeader title="Fitness" action={<ButtonLink to="/fitness/calculations" kind="secondary">Body numbers</ButtonLink>}>
        {profile.bmi ? `Your BMI is ${profile.bmi}${profile.bmr ? ` and you use about ${profile.bmr.toLocaleString('en')} kcal a day at rest` : ''}.` : 'Log what you do each day. Calories are estimates.'}
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <DateNav
          unit="week" label={`${readable(monday, { day: 'numeric', month: 'short' })} to ${readable(addDays(monday, 6), { day: 'numeric', month: 'short' })}`} atEnd={monday >= thisWeek}
          onBack={() => setMonday(addDays(monday, -7))} onForward={() => setMonday(addDays(monday, 7))} onToday={() => setMonday(thisWeek)}
        />
        <Button onClick={() => setDialog({ day: todayName || 'Monday' })}><Plus size={18} aria-hidden="true" />Log exercise</Button>
      </div>
      {exercises.error && <ErrorState error={exercises.error} onRetry={exercises.reload} className="mb-4" />}

      <Loaded state={week} label="Loading your week" lines={8}>
        {({ activities }) => {
          const totals = WEEKDAYS.map((day) => burned(activities[day]));
          return (
            <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-start">
              <section aria-labelledby="burned" className="panel lg:order-last lg:sticky lg:top-8">
                <h2 id="burned" className="heading">{totals.reduce((a, b) => a + b, 0).toLocaleString('en')} kcal burned</h2>
                <p className="mb-4 text-ink-soft">{totals.filter(Boolean).length} of 7 days active</p>
                <Columns label="Calories burned by day" tone="body" max={Math.max(...totals, 1)} items={WEEKDAYS.map((day, i) => ({ name: day, short: day.slice(0, 2), value: totals[i], text: totals[i] ? totals[i].toLocaleString('en') : '0' }))} />
              </section>
              <div className="divide-y divide-line rounded-panel border border-line bg-surface">
                {WEEKDAYS.map((day, i) => (
                  <section key={day} aria-label={day} className="px-5 py-3 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="subheading">{day}{day === todayName && <span className="font-normal text-ink-soft"> (today)</span>}</h2>
                      <Button kind="quiet" small className="-mr-3" aria-label={`Add exercise to ${day}`} onClick={() => setDialog({ day })}><Plus size={16} aria-hidden="true" />Add</Button>
                    </div>
                    {activities[day].length > 0 && (
                      <ul className="divide-y divide-line">
                        {activities[day].map((log) => (
                          <LogRow
                            key={log._id} log={log}
                            onAmount={(l, amounts) => attempt(() => updateExerciseLog(l._id, amounts))}
                            onChange={(l) => setDialog({ day, log: l })}
                            onRemove={(l) => attempt(() => deleteExerciseLog(l._id), `${nameOf(l)} removed`)}
                          />
                        ))}
                      </ul>
                    )}
                    {activities[day].length === 0 && <p className="pb-1 text-sm text-ink-soft">{totals[i] ? '' : 'Nothing logged'}</p>}
                  </section>
                ))}
              </div>
            </div>
          );
        }}
      </Loaded>

      {dialog && (
        <ExerciseDialog
          day={dialog.day} log={dialog.log} state={exercises}
          onDay={(day) => setDialog({ ...dialog, day })} onClose={() => setDialog(null)} onSave={save}
        />
      )}
    </>
  );
}
