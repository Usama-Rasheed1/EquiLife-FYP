import { useState } from 'react';
import { Link } from 'react-router-dom';
import useLoad from '../hooks/useLoad';
import { useToast } from '../hooks/useToast';
import { endGoal, getAvailableGoals, getGoals, restartGoal, startGoal } from '../services/goalService';
import { amount, NEEDS, tipsFor, UNIT } from '../lib/goals';
import { Badge, Button, ConfirmDialog, Dialog, EmptyState, Loaded, Meter, Notice, PageHeader } from '../components/ui';

const load = async () => {
  const [goals, available] = await Promise.all([getGoals(), getAvailableGoals()]);
  return { active: goals.filter((g) => g.status !== 'completed'), done: goals.filter((g) => g.status === 'completed'), available };
};

function ActiveGoal({ goal, onEnd }) {
  const unit = UNIT[goal.goalType];
  const progress = Math.round(goal.progress);
  return (
    <li className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="subheading text-lg">{goal.title}</h3>
        {goal.status === 'almost_done' && <Badge kind="good">Almost there</Badge>}
        <Button kind="danger-quiet" small className="-my-1 ml-auto" aria-label={`End goal: ${goal.title}`} onClick={() => onEnd(goal)}>End goal</Button>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <div className="flex-1"><Meter label={`Progress: ${goal.title}`} value={progress} text={`${progress}%`} /></div>
        <span className="font-bold tabular-nums">{progress}%</span>
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1">
        {[['Start', goal.baseValue], ['Now', goal.currentValue], ['Target', goal.targetValue]].map(([label, value]) => (
          <div key={label} className="flex gap-2"><dt className="text-ink-soft">{label}</dt><dd className="font-bold tabular-nums">{amount(value ?? 0)}</dd></div>
        ))}
        <div className="text-ink-soft"><dt className="sr-only">Measured in</dt><dd>{unit}</dd></div>
      </dl>
      <details className="mt-3">
        <summary className="link inline-block py-1">Ideas that may help</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">{tipsFor(goal).map((tip) => <li key={tip}>{tip}</li>)}</ul>
      </details>
    </li>
  );
}

/** Weight is the only goal that can go either way. */
function WeightDialog({ goal, onClose, onStart }) {
  const [direction, setDirection] = useState('decrease');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onStart(goal, direction);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  const options = [['decrease', 'Lose weight', 0.9], ['increase', 'Gain weight', 1.1]];
  return (
    <Dialog open onClose={onClose} title="Which way?">
      <form onSubmit={submit}>
        <fieldset className="space-y-2">
          <legend className="mb-3 text-ink-soft">You weigh {amount(goal.currentValue)} kg now. The target is a 10% change.</legend>
          {options.map(([value, label, factor]) => (
            <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-edge px-4 has-checked:border-action has-checked:bg-sky-soft has-checked:font-bold">
              <input type="radio" name="direction" className="size-5 accent-action" checked={direction === value} onChange={() => setDirection(value)} />
              {label}, to {amount(goal.currentValue * factor)} kg
            </label>
          ))}
        </fieldset>
        {error && <Notice kind="bad" className="mt-4">{error}</Notice>}
        <div className="mt-6 flex justify-end"><Button type="submit" busy={busy}>Start goal</Button></div>
      </form>
    </Dialog>
  );
}

export default function Goals() {
  const state = useLoad(load);
  const toast = useToast();
  const [ending, setEnding] = useState(null);
  const [weight, setWeight] = useState(null);
  const [busy, setBusy] = useState(null);

  const start = async (goal, direction) => {
    await startGoal(goal.goalType, direction);
    toast.done('Goal started');
    setWeight(null);
    state.reload();
  };
  const attempt = async (id, action) => {
    setBusy(id);
    try {
      await action();
    } catch (err) {
      toast.failed(err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader title="Goals">Each goal starts from your latest number and moves by itself as you log.</PageHeader>
      <Loaded state={state} label="Loading your goals" lines={8}>
        {({ active, done, available }) => (
          <>
            <section aria-labelledby="active">
              <h2 id="active" className="heading mb-3">Active</h2>
              {active.length === 0 ? <EmptyState title="No active goals">Choose one below to get started.</EmptyState> : (
                <ul className="divide-y divide-line rounded-panel border border-line bg-surface">{active.map((g) => <ActiveGoal key={g._id} goal={g} onEnd={setEnding} />)}</ul>
              )}
            </section>

            <section aria-labelledby="available" className="mt-10">
              <h2 id="available" className="heading mb-3">Start a goal</h2>
              <ul className="divide-y divide-line border-y border-line">
                {available.filter((g) => !g.hasActiveGoal).map((goal) => {
                  const [need, link] = NEEDS[goal.goalType];
                  return (
                    <li key={goal.goalType} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
                      <div className="min-w-0 flex-1 basis-64">
                        <h3 className="subheading">{goal.goalType === 'weight' ? 'Change my weight' : goal.title}</h3>
                        <p className="text-ink-soft">{goal.goalType === 'weight' ? 'Lose or gain 10% at your own pace.' : goal.description}</p>
                      </div>
                      {goal.canStart && <Button kind="secondary" busy={busy === goal.goalType} aria-label={`Start goal: ${goal.title}`} onClick={() => (goal.goalType === 'weight' ? setWeight(goal) : attempt(goal.goalType, () => start(goal)))}>Start goal</Button>}
                      {!goal.canStart && !goal.hasBaseValue && <Link className="link inline-block py-2" to={link}>{need}</Link>}
                      {!goal.canStart && goal.hasBaseValue && <span className="text-ink-soft">{UNIT[goal.goalType] === 'points' ? 'Your score is already the best it can be' : need}</span>}
                    </li>
                  );
                })}
              </ul>
              {available.every((g) => g.hasActiveGoal) && <p className="py-3 text-ink-soft">You have started every goal there is.</p>}
            </section>

            {done.length > 0 && (
              <section aria-labelledby="done" className="mt-10">
                <h2 id="done" className="heading mb-3">Reached</h2>
                <ul className="divide-y divide-line border-y border-line">
                  {done.map((goal) => (
                    <li key={goal._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <span><span className="font-bold">{goal.title}</span><span className="block text-ink-soft">From {amount(goal.baseValue)} to {amount(goal.currentValue)} {UNIT[goal.goalType]}</span></span>
                      {!active.some((a) => a.goalType === goal.goalType) && (
                        <Button kind="secondary" small busy={busy === goal._id} aria-label={`Start again: ${goal.title}`} onClick={() => attempt(goal._id, async () => { await restartGoal(goal._id); toast.done('Goal started again'); state.reload(); })}>Start again</Button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </Loaded>

      {weight && <WeightDialog goal={weight} onClose={() => setWeight(null)} onStart={start} />}
      <ConfirmDialog open={Boolean(ending)} onClose={() => setEnding(null)} title="End this goal?" confirmLabel="End goal" onConfirm={async () => { await endGoal(ending._id); toast.done('Goal ended'); state.reload(); }}>
        “{ending?.title}” and its progress will be deleted. Your check-ins, meals and workouts stay.
      </ConfirmDialog>
    </>
  );
}
