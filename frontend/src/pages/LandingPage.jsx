import { useState } from 'react';
import { Apple, Brain, Dumbbell } from 'lucide-react';
import PublicLayout from '../components/public/PublicLayout';
import Faq from '../components/public/Faq';
import { Button, ButtonLink } from '../components/ui';
import { GROUPS } from '../lib/groups';

const ANSWERS = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day'];

/** The real first question of the GAD-7. Nothing is sent or stored. */
function FirstQuestion() {
  const [answer, setAnswer] = useState(null);
  return (
    <div className="rounded-panel border-4 border-action bg-surface p-5 sm:p-7">
      <fieldset>
        <legend className="text-xl font-bold sm:text-2xl">In the last two weeks, how often have you felt nervous, anxious or on edge?</legend>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {ANSWERS.map((text) => (
            <label key={text} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-edge px-3 hover:bg-page has-checked:border-action has-checked:bg-sky-soft has-checked:font-bold">
              <input type="radio" name="first-question" className="size-5 accent-action" checked={answer === text} onChange={() => setAnswer(text)} />
              {text}
            </label>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite">
        {answer && (
          <div className="mt-5 animate-rise">
            <p>That is the first of seven questions in the GAD-7, a questionnaire clinics use to ask about anxiety. Your answer stayed in this browser and was not saved.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <ButtonLink to="/signup">Create an account to take it</ButtonLink>
              <Button kind="quiet" onClick={() => setAnswer(null)}>Clear my answer</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const PARTS = [
  { icon: Brain, disc: 'bg-mind', title: 'Mind', text: 'Take the GAD-7, PHQ-9 or GHQ-12 once a day at most. See how each score moves over five weeks.' },
  { icon: Dumbbell, disc: 'bg-body', title: 'Body', text: 'Log minutes or reps for each day of the week. Add your own exercises, and work out your BMI and daily calorie needs.' },
  { icon: Apple, disc: 'bg-food', title: 'Food', text: 'Log breakfast, lunch, dinner and snacks. Calories, protein, carbs and fat are added up for you.' },
];

export default function LandingPage() {
  return (
    <PublicLayout title="EquiLife: check in on your mind, body and food">
      <section className="relative overflow-hidden bg-sky-soft">
        <div className="relative mx-auto grid max-w-6xl items-end gap-8 px-4 pb-14 pt-8 sm:px-6 lg:grid-cols-[3fr_2fr] lg:pb-0 lg:pt-14">
          <div className="lg:pb-20">
            <h1 className="max-w-xl text-4xl font-bold tracking-tight sm:text-6xl">How have the last two weeks been?</h1>
            <p className="mb-8 mt-4 max-w-prose text-lg">EquiLife is one place to check in on your mind, move your body and keep track of what you eat. Start with one question.</p>
            <FirstQuestion />
          </div>
          <img src="/img/logo.webp" alt="" width="266" height="340" className="mx-auto hidden w-full max-w-sm lg:block" />
        </div>
      </section>

      <section aria-labelledby="parts" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 id="parts" className="max-w-2xl text-3xl font-bold">Three parts of the same life, side by side</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {PARTS.map(({ icon: Icon, disc, title, text }) => (
            <div key={title}>
              <span className={`grid size-14 place-items-center rounded-full text-white ${disc}`}><Icon size={28} aria-hidden="true" /></span>
              <h3 className="mt-4 text-xl font-bold">{title}</h3>
              <p className="mt-1 text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="together" className="bg-page">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 id="together" className="text-3xl font-bold">Small goals, and people to share them with</h2>
            <p className="mt-3 max-w-prose text-ink-soft">Set a goal that starts from your own numbers. Take on a short challenge, such as five days of deep breathing, and earn points when you finish. Talk about it in one of five groups.</p>
            <ButtonLink to="/signup" className="mt-6">Create an account</ButtonLink>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {GROUPS.map((g) => (
              <li key={g.id} className="flex items-center gap-4 py-3">
                <img src={g.image} alt="" loading="lazy" className="size-11 rounded-full object-cover" />
                <span><span className="block font-bold">{g.id}</span><span className="text-ink-soft">{g.about}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Faq />
    </PublicLayout>
  );
}
