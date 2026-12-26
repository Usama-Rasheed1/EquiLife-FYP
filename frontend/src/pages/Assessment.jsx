import { useState } from 'react';
import useLoad from '../hooks/useLoad';
import assessmentService from '../services/assessmentService';
import AssessmentModal from '../components/AssessmentModal';
import TrendChart from '../components/TrendChart';
import { MAX_SCORE, weekRows } from '../lib/wellness';
import { isTodayOnServer } from '../lib/assessments';
import { Badge, Button, EmptyState, Loaded, Notice, PageHeader } from '../components/ui';

const TOPIC = { 'GAD-7': 'Anxiety', 'PHQ-9': 'Low mood', 'GHQ-12': 'General distress' };
const TREND = {
  improving: ['good', 'Improving', 'Your last five weeks point towards better scores.'],
  stable: ['info', 'Steady', 'Your last five weeks point towards similar scores.'],
  worsening: ['warn', 'Getting harder', 'Your last five weeks point towards higher scores. Talking to a doctor or counsellor could help.'],
};
const RULES = ['Keep regular sleep hours.', 'Move a little every day.', 'Stay in touch with people.', 'Take quiet moments to breathe.', 'Ask for help when you need it.'];

const load = async () => {
  const [{ assessments }, { latestScores }, { graphData }] = await Promise.all([
    assessmentService.getAssessments(), assessmentService.getLatestScores(), assessmentService.getGraphTrends(),
  ]);
  return { assessments, latest: Object.fromEntries(Object.values(latestScores).filter(Boolean).map((r) => [r.assessmentName, r])), rows: weekRows(graphData) };
};

function Prediction() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const ask = async () => {
    setBusy(true);
    setError('');
    try {
      setResult(await assessmentService.getTrendPrediction());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const [kind, title, text] = (result?.available && TREND[result.trend]) || [];
  return (
    <div className="mt-6 border-t border-line pt-5">
      <h3 className="subheading">Where is this going?</h3>
      <p className="mb-3 mt-1 max-w-prose text-ink-soft">A computer model looks at five full weeks of all three check-ins and estimates the direction. It can be wrong.</p>
      <Button kind="secondary" busy={busy} onClick={ask}>Estimate my trend</Button>
      <div className="mt-3">
        {error && <Notice kind="bad">{error}</Notice>}
        {title && <Notice kind={kind}><strong>{title}.</strong> {text}</Notice>}
        {result && !result.available && <Notice>You have {result.weeksCompleted} of the {result.weeksNeeded} full weeks this needs. A full week has all three check-ins.</Notice>}
      </div>
    </div>
  );
}

function Trends({ rows, latest }) {
  if (!rows.length) return <EmptyState title="Nothing to show yet">Your scores appear here after your first check-in.</EmptyState>;
  return (
    <>
      <div className="grid gap-6 md:grid-cols-3">
        {Object.entries(MAX_SCORE).map(([name, max]) => (
          <figure key={name}>
            <figcaption className="mb-1">
              <span className="font-bold">{TOPIC[name]}</span> <span className="text-ink-soft">({name})</span>
              <span className="block text-sm text-ink-soft">{latest[name] ? `Latest: ${latest[name].totalScore} of ${max}, ${latest[name].severityLabel.toLowerCase()}` : 'Not taken yet'}</span>
            </figcaption>
            <TrendChart rows={rows} dataKey={name} max={max} label={`${TOPIC[name]} by week, 0 to ${max}`} />
          </figure>
        ))}
      </div>
      <details className="mt-4">
        <summary className="link inline-block py-1">Show the numbers</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full max-w-lg text-left tabular-nums">
            <thead><tr className="border-b border-line"><th scope="col" className="py-2 pr-4">Week</th>{Object.keys(MAX_SCORE).map((n) => <th key={n} scope="col" className="py-2 pr-4">{n}</th>)}</tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-line"><th scope="row" className="py-2 pr-4 font-normal">{r.label}</th>{Object.keys(MAX_SCORE).map((n) => <td key={n} className="py-2 pr-4">{r[n] ?? 'None'}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

export default function Assessment() {
  const state = useLoad(load);
  const [taking, setTaking] = useState(null);

  return (
    <>
      <PageHeader title="Mind">Short questionnaires about the last two weeks. You can take each one once a day.</PageHeader>
      <Loaded state={state} label="Loading check-ins" lines={8}>
        {({ assessments, latest, rows }) => (
          <>
            <section aria-label="Check-ins" className="divide-y divide-line rounded-panel border border-line bg-surface">
              {assessments.map((a) => {
                const done = isTodayOnServer(latest[a.name]?.createdAt);
                return (
                  <div key={a._id} className="flex flex-wrap items-center justify-between gap-4 p-5 sm:flex-nowrap sm:p-6">
                    <div>
                      <h2 className="heading">{TOPIC[a.name] || a.shortName} <span className="font-normal text-ink-soft">{a.name}</span></h2>
                      <p className="mt-1 max-w-prose text-ink-soft">{a.description}</p>
                      <p className="mt-1 text-sm">{a.totalQuestions} questions</p>
                    </div>
                    {done ? <Badge kind="good">Done today</Badge> : <Button className="shrink-0" aria-label={`Start ${a.name}`} onClick={() => setTaking(a._id)}>Start</Button>}
                  </div>
                );
              })}
            </section>
            {assessments.length === 0 && <EmptyState title="No check-ins are set up">An administrator needs to add the questionnaires.</EmptyState>}

            <section aria-labelledby="trends" className="panel mt-8">
              <h2 id="trends" className="heading">Your last five weeks</h2>
              <p className="mb-5 mt-1 text-ink-soft">Lower scores are better.</p>
              <Trends rows={rows} latest={latest} />
              {rows.filter((r) => Object.keys(MAX_SCORE).some((n) => r[n] !== null)).length >= 5 && <Prediction />}
            </section>

            <div className="mt-10 grid gap-10 md:grid-cols-2">
              <section aria-labelledby="before">
                <h2 id="before" className="heading mb-3">Before you begin</h2>
                <ul className="list-disc space-y-1.5 pl-5 text-ink-soft">
                  <li>Think about the last two weeks, not only today.</li>
                  <li>Pick the answer that fits best. There are no wrong ones.</li>
                  <li>Find a quiet spot. It takes a few minutes.</li>
                  <li>The result shows a pattern. It is not a diagnosis.</li>
                </ul>
              </section>
              <section aria-labelledby="rules">
                <h2 id="rules" className="heading mb-3">Five habits that help</h2>
                <ul className="list-disc space-y-1.5 pl-5 text-ink-soft">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
              </section>
            </div>
          </>
        )}
      </Loaded>
      <AssessmentModal testId={taking} onClose={(changed) => { setTaking(null); if (changed) state.reload(); }} />
    </>
  );
}
