import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Apple, Brain, Dumbbell } from 'lucide-react';
import useLoad from '../hooks/useLoad';
import { getActivitySummary } from '../services/activitySummaryService';
import { getGoals } from '../services/goalService';
import { getLeaderboard } from '../services/gamificationService';
import { mindScore, weekRows, wellnessIndex } from '../lib/wellness';
import { GROUPS } from '../lib/groups';
import { ButtonLink, EmptyState, Loaded, Meter } from '../components/ui';
import Columns from '../components/ui/Columns';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return 'Hello';
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};
const number = (n) => n.toLocaleString('en');

const Part = ({ icon: Icon, disc, title, value, unit, note, meter, action }) => (
  <section aria-label={title} className="flex flex-col p-5 sm:p-6">
    <h3 className="flex items-center gap-2 font-bold">
      <span className={`grid size-8 place-items-center rounded-full text-white ${disc}`}><Icon size={17} aria-hidden="true" /></span>{title}
    </h3>
    <p className="mt-4"><span className="text-4xl font-bold">{value}</span>{unit && <span className="text-ink-soft"> {unit}</span>}</p>
    <p className="mb-4 mt-1 text-ink-soft">{note}</p>
    <div className="mt-auto">
      {meter}
      <div className="mt-4">{action}</div>
    </div>
  </section>
);

const Count = ({ text, ...meter }) => (<><p className="mb-1.5 text-sm">{text}</p><Meter text={text} {...meter} /></>);

/** How the mind score moved between the last two weeks that have one. */
function mindChange(graphData) {
  const scores = weekRows(graphData).map(mindScore).filter((s) => s !== null);
  if (scores.length < 2) return 'Your wellbeing from your latest check-ins, where 10 is best.';
  const change = Math.round((scores.at(-1) - scores.at(-2)) * 10) / 10;
  if (change === 0) return 'The same as the week before. 10 is best.';
  return `${Math.abs(change)} ${change > 0 ? 'better' : 'lower'} than the week before. 10 is best.`;
}

function Week({ summary, profile }) {
  const mind = mindScore(summary.scores);
  return (
    <div className="grid divide-y divide-line rounded-panel border border-line bg-surface md:grid-cols-3 md:divide-x md:divide-y-0">
      <Part
        icon={Brain} disc="bg-mind" title="Mind"
        value={mind ?? 'No score yet'} unit={mind !== null && 'of 10'}
        note={mind === null ? 'Take a check-in to see how you are doing.' : mindChange(summary.graphData)}
        meter={<Count label="Check-ins this week" tone="mind" value={summary.checkIns} max={3} text={`${summary.checkIns} of 3 check-ins this week`} />}
        action={<ButtonLink to="/dashboard/assessment" kind="secondary" small>Check in</ButtonLink>}
      />
      <Part
        icon={Dumbbell} disc="bg-body" title="Body"
        value={number(summary.burnedThisWeek)} unit="kcal burned this week"
        note={profile.weightKg ? `Your weight is ${profile.weightKg} kg.` : 'Add your weight in Body numbers.'}
        meter={<Count label="Active days this week" tone="body" value={summary.activeDays} max={7} text={`${summary.activeDays} of 7 days active`} />}
        action={<ButtonLink to="/dashboard/fitness" kind="secondary" small>Log exercise</ButtonLink>}
      />
      <Part
        icon={Apple} disc="bg-food" title="Food"
        value={number(summary.eatenToday)} unit="kcal eaten today"
        note={foodNote(summary)}
        meter={<Count label="Meals logged today" tone="food" value={summary.mainMeals} max={3} text={`${summary.mainMeals} of 3 meals logged today`} />}
        action={<ButtonLink to="/dashboard/nutrition" kind="secondary" small>Log food</ButtonLink>}
      />
    </div>
  );
}

function WellnessIndex({ graphData, bmi }) {
  const rows = weekRows(graphData).map((week) => ({ name: week.label, short: week.label.replace('Week ', 'W'), value: wellnessIndex(week, bmi) }));
  if (!rows.some((r) => r.value !== null)) {
    return <EmptyState title="Your first week starts with a check-in" action={<ButtonLink to="/dashboard/assessment" small>Take a check-in</ButtonLink>}>Each week you check in adds a column here.</EmptyState>;
  }
  return <Columns label="Wellness index by week, out of 10" items={rows} max={10} />;
}

const Title = ({ id, children, to, link }) => (
  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
    <h2 id={id} className="heading">{children}</h2>
    {to && <Link to={to} className="link inline-block py-1">{link}</Link>}
  </div>
);

const foodNote = ({ eatenToday, burnedToday }) => {
  if (!eatenToday) return 'Add what you eat to see your day.';
  if (!burnedToday) return 'No exercise logged today.';
  const balance = eatenToday - burnedToday;
  return `${number(Math.abs(balance))} kcal ${balance >= 0 ? 'more' : 'less'} than you burned through exercise.`;
};

export default function Dashboard() {
  const profile = useSelector((s) => s.user.profile);
  const summary = useLoad(getActivitySummary);
  const goals = useLoad(getGoals);
  const leaders = useLoad(getLeaderboard);
  const firstName = (profile.fullName || '').split(' ')[0];

  return (
    <>
      <title>Home | EquiLife</title>
      <h1 className="title mb-6">{greeting()}{firstName && `, ${firstName}`}</h1>

      <section aria-labelledby="week">
        <h2 id="week" className="sr-only">Your week</h2>
        <Loaded state={summary} label="Loading your week" lines={6}>{(data) => <Week summary={data} profile={profile} />}</Loaded>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[3fr_2fr]">
        <section aria-labelledby="index" className="panel">
          <Title id="index">Wellness index</Title>
          <p className="mb-4 max-w-prose text-ink-soft">
            {profile.bmi ? 'Your check-ins (60%) and your current BMI (40%) in one number for each week. 10 is best.' : 'Based on your check-ins. Add your height and weight to include your BMI. 10 is best.'}
          </p>
          <Loaded state={summary} label="Loading your index" lines={4}>{(data) => <WellnessIndex graphData={data.graphData} bmi={profile.bmi} />}</Loaded>
        </section>

        <section aria-labelledby="goals" className="panel">
          <Title id="goals" to="/dashboard/goals" link="All goals">Your goals</Title>
          <Loaded state={goals} label="Loading your goals">
            {(list) => {
              const active = list.filter((g) => g.status !== 'completed').slice(0, 5);
              return active.length === 0 ? (
                <EmptyState title="No goals yet" action={<ButtonLink to="/dashboard/goals" small>Choose a goal</ButtonLink>}>Goals start from your own numbers.</EmptyState>
              ) : (
                <ul className="space-y-4">
                  {active.map((goal) => (
                    <li key={goal._id}>
                      <p className="mb-1.5 flex justify-between gap-3"><span>{goal.title}</span><span className="font-bold tabular-nums">{Math.round(goal.progress)}%</span></p>
                      <Meter label={goal.title} value={Math.round(goal.progress)} />
                    </li>
                  ))}
                </ul>
              );
            }}
          </Loaded>
        </section>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="leaders">
          <Title id="leaders" to="/dashboard/gamification" link="See challenges">Most points</Title>
          <Loaded state={leaders} label="Loading the leaderboard">
            {(list) => (list.length === 0 ? (
              <EmptyState title="Nobody has points yet">Finish a challenge to be the first.</EmptyState>
            ) : (
              <ol className="divide-y divide-line border-y border-line">
                {list.slice(0, 3).map((person) => (
                  <li key={person.id} className="flex items-center gap-4 py-3">
                    <span className="w-6 text-center text-lg font-bold text-action">{person.rank}</span>
                    <span className="min-w-0 flex-1 truncate">{person.name}</span>
                    <span className="tabular-nums text-ink-soft">{number(person.points)} points</span>
                  </li>
                ))}
              </ol>
            ))}
          </Loaded>
        </section>

        <section aria-labelledby="community">
          <Title id="community" to="/dashboard/community" link="All groups">Talk to others</Title>
          <ul className="divide-y divide-line border-y border-line">
            {GROUPS.slice(0, 3).map((group) => (
              <li key={group.id}>
                <Link to={`/dashboard/community?group=${encodeURIComponent(group.id)}`} className="flex items-center gap-4 py-2 hover:bg-sky-soft">
                  <img src={group.image} alt="" loading="lazy" className="size-10 rounded-full object-cover" />
                  <span><span className="block font-bold">{group.id}</span><span className="text-ink-soft">{group.about}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
