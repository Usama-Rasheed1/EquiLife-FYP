import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import authService from '../services/authService';
import { setProfile } from '../store/userSlice';
import { ageOn, bmiCategory, bodyFat, CATEGORIES } from '../lib/body';
import { today } from '../lib/dates';
import { useToast } from '../hooks/useToast';
import { Button, Field, Notice, PageHeader } from '../components/ui';

const ACTIVITY = [
  ['sedentary', 'Mostly sitting'],
  ['lightActivity', 'Light exercise 1 to 3 days a week'],
  ['moderateActivity', 'Moderate exercise 3 to 5 days a week'],
  ['active', 'Hard exercise 6 to 7 days a week'],
  ['veryActive', 'Very hard exercise or a physical job'],
];

const Figure = ({ title, value, unit, children }) => (
  <div className="p-5 sm:p-6">
    <h3 className="font-bold">{title}</h3>
    <p className="mt-2"><span className="text-4xl font-bold">{value}</span>{unit && <span className="text-ink-soft"> {unit}</span>}</p>
    <p className="mt-1 text-ink-soft">{children}</p>
  </div>
);

function Results({ profile }) {
  const age = ageOn(profile.dob);
  const adult = age >= 18;
  const category = bmiCategory(profile.bmi);
  return (
    <>
      <section aria-label="Your numbers" className="grid divide-y divide-line rounded-panel border border-line bg-surface md:grid-cols-3 md:divide-x md:divide-y-0">
        <Figure title="Body mass index (BMI)" value={profile.bmi}>{adult ? category.name : 'The adult ranges do not apply under 18.'}</Figure>
        <Figure title="Energy at rest (BMR)" value={profile.bmr.toLocaleString('en')} unit="kcal a day">What your body uses if you rest all day.</Figure>
        <Figure title="Body fat" value={adult ? `${bodyFat(profile)}%` : 'Not shown'}>{adult ? 'A rough estimate from your BMI and age.' : 'This estimate is only for adults.'}</Figure>
      </section>
      {adult && <Notice className="mt-6">{category.advice}</Notice>}

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="needs">
          <h2 id="needs" className="heading mb-3">Calories you need in a day</h2>
          <table className="w-full text-left">
            <thead className="sr-only"><tr><th scope="col">Activity</th><th scope="col">Calories</th></tr></thead>
            <tbody>
              {ACTIVITY.map(([key, label]) => (
                <tr key={key} className="border-y border-line"><th scope="row" className="py-3 pr-4 font-normal">{label}</th><td className="whitespace-nowrap py-3 text-right font-bold tabular-nums">{profile.dailyCalories?.[key]?.toLocaleString('en')} kcal</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        {adult && (
          <section aria-labelledby="ranges">
            <h2 id="ranges" className="heading mb-3">BMI ranges for adults</h2>
            <table className="w-full text-left">
              <thead className="sr-only"><tr><th scope="col">Range</th><th scope="col">BMI</th></tr></thead>
              <tbody>
                {CATEGORIES.map((c) => (
                  <tr key={c.name} className={`border-y border-line ${c === category ? 'bg-sky-soft font-bold' : ''}`}>
                    <th scope="row" className="px-3 py-3 font-[inherit]">{c.name}{c === category && ' (you)'}</th><td className="px-3 py-3 text-right tabular-nums">{c.range}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </>
  );
}

function BodyForm({ profile, onSaved }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const [form, setForm] = useState({
    weight: profile.weightKg ?? '', height: profile.heightCm ?? '', dob: profile.dob?.slice(0, 10) || '', gender: profile.gender || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (name) => ({ required: true, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      dispatch(setProfile(await authService.saveFitnessCalculations(form)));
      toast.done('Numbers saved');
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="panel max-w-xl space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Weight (kg)" type="number" inputMode="decimal" min="20" max="500" step="any" {...set('weight')} />
        <Field label="Height (cm)" type="number" inputMode="decimal" min="50" max="272" step="any" {...set('height')} />
        <Field label="Date of birth" type="date" min="1900-01-01" max={today()} {...set('dob')} />
        <Field label="Gender" as="select" hint="The formula differs for women and men." {...set('gender')}>
          <option value="">Choose</option>
          <option value="female">Female</option>
          <option value="male">Male</option>
        </Field>
      </div>
      {error && <Notice kind="bad">{error}</Notice>}
      <Button type="submit" busy={busy}>Calculate and save</Button>
    </form>
  );
}

export default function FitnessCalculations() {
  const profile = useSelector((s) => s.user.profile);
  const complete = Boolean(profile.bmi && profile.bmr && profile.dob);
  const [editing, setEditing] = useState(!complete);
  return (
    <>
      <PageHeader title="Body numbers" action={!editing && <Button kind="secondary" onClick={() => setEditing(true)}>Change my details</Button>}>
        Your BMI and how much energy your body needs.
      </PageHeader>
      {editing ? <BodyForm profile={profile} onSaved={() => setEditing(false)} /> : <Results profile={profile} />}
    </>
  );
}
