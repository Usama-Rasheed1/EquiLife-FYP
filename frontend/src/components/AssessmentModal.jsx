import { useEffect, useRef, useState } from 'react';
import useLoad from '../hooks/useLoad';
import assessmentService from '../services/assessmentService';
import { generalAdvice, meaningOf } from '../lib/assessments';
import { MAX_SCORE } from '../lib/wellness';
import { Button, Dialog, Loaded, Meter, Notice } from './ui';

/** Shown whenever an answer mentions self-harm, whatever the score is. */
const Support = () => (
  <div role="alert" className="mt-5 rounded-control border-4 border-action p-4">
    <p className="text-lg font-bold">You do not have to carry this alone</p>
    <p className="mt-1">You told us you have had thoughts of being better off dead or of hurting yourself. Please tell someone today: a person you trust, a doctor or a crisis line.</p>
    <p className="mt-2 font-bold">If you might act on these thoughts, call your local emergency number now, or go to the nearest hospital.</p>
  </div>
);

function Suggestion({ name, level }) {
  const [state, setState] = useState({ status: 'idle' });
  const ask = async () => {
    setState({ status: 'busy' });
    try {
      const { suggestion } = await assessmentService.generateSuggestion(name);
      setState({ status: 'done', text: suggestion, ai: true });
    } catch {
      setState({ status: 'done', text: generalAdvice(level), ai: false });
    }
  };
  if (state.status !== 'done') {
    return (
      <div className="mt-6 border-t border-line pt-5">
        <Button kind="secondary" busy={state.status === 'busy'} onClick={ask}>Suggest something that may help</Button>
        <p className="mt-2 text-sm text-ink-soft">This sends your age, this check-in, your score and its level to an AI service. It does not send your name, email or answers.</p>
      </div>
    );
  }
  return (
    <div aria-live="polite" className="mt-6 border-t border-line pt-5">
      <h3 className="subheading">Something that may help</h3>
      <p className="mt-2 whitespace-pre-line">{state.text}</p>
      <p className="mt-2 text-sm text-ink-soft">{state.ai ? 'Written by AI. It is not medical advice.' : 'This is general advice, because the AI service could not be reached.'}</p>
    </div>
  );
}

function Result({ result, onDone }) {
  const { assessmentName: name, totalScore, severityLabel, needsSupport } = result;
  return (
    <div>
      <p><span className="text-5xl font-bold">{totalScore}</span> <span className="text-ink-soft">of {MAX_SCORE[name]}, lower is better</span></p>
      <p className="mt-2 text-xl font-bold">Level: {severityLabel.toLowerCase()}</p>
      <p className="mt-1">{meaningOf(name, severityLabel)}</p>
      <p className="mt-1 text-sm text-ink-soft">This is not a diagnosis.</p>
      {needsSupport && <Support />}
      <Suggestion name={name} level={severityLabel} />
      <div className="mt-6 flex justify-end"><Button onClick={onDone}>Done</Button></div>
    </div>
  );
}

function Questions({ assessment, onAnswer, onResult }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const legend = useRef(null);
  const moved = useRef(false);
  const { questions, _id } = assessment;
  const last = index === questions.length - 1;
  const answered = answers[index] !== undefined;

  // Move the focus to the new question, so screen readers read it out
  useEffect(() => { if (moved.current) legend.current?.focus(); }, [index]);
  const go = (to) => { moved.current = true; setIndex(to); };

  const next = async (e) => {
    e.preventDefault();
    if (!answered) return;
    if (!last) { go(index + 1); return; }
    setBusy(true);
    setError('');
    try {
      onResult((await assessmentService.submitAssessment(_id, answers)).result);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={next}>
      <p className="mb-1.5 text-sm text-ink-soft">Question {index + 1} of {questions.length}</p>
      <Meter label="Progress" tone="mind" value={index + 1} max={questions.length} text={`Question ${index + 1} of ${questions.length}`} />
      <fieldset className="mt-6" disabled={busy}>
        <legend ref={legend} tabIndex={-1} className="outline-none">
          <span className="block text-ink-soft">In the last two weeks:</span>
          <span className="block text-xl font-bold">{questions[index].questionText}</span>
        </legend>
        <div className="mt-4 space-y-2">
          {questions[index].options.map((option, i) => (
            <label key={`${index}-${i}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-edge px-4 hover:bg-page has-checked:border-action has-checked:bg-sky-soft has-checked:font-bold">
              <input type="radio" name={`question-${index}`} className="size-5 accent-action" checked={answers[index] === i} onChange={() => { setAnswers({ ...answers, [index]: i }); onAnswer(); }} />
              {option.optionText}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <Notice kind="bad" className="mt-4">{error}</Notice>}
      <div className="mt-6 flex justify-between gap-3">
        <Button kind="secondary" disabled={index === 0 || busy} onClick={() => go(index - 1)}>Back</Button>
        <Button type="submit" busy={busy} disabled={!answered}>{last ? 'See my result' : 'Next'}</Button>
      </div>
    </form>
  );
}

function Session({ testId, onClose }) {
  const state = useLoad(async () => (await assessmentService.getAssessmentQuestions(testId)).assessment, testId);
  const [started, setStarted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [result, setResult] = useState(null);

  const close = () => {
    if (started && !result && !leaving) setLeaving(true);
    else onClose(Boolean(result));
  };
  return (
    <Dialog open onClose={close} title={result ? 'Your result' : state.data ? `${state.data.shortName} (${state.data.name})` : 'Check-in'}>
      {leaving && !result && (
        <div role="alert" className="mb-5 rounded-control bg-warn-soft p-4 text-warn">
          <p>If you leave now, your answers are lost.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button small onClick={() => setLeaving(false)}>Keep going</Button>
            <Button small kind="danger-quiet" onClick={() => onClose(false)}>Leave</Button>
          </div>
        </div>
      )}
      {result ? <Result result={result} onDone={() => onClose(true)} /> : (
        <Loaded state={state} label="Loading questions" lines={5}>
          {(assessment) => <Questions assessment={assessment} onAnswer={() => setStarted(true)} onResult={setResult} />}
        </Loaded>
      )}
    </Dialog>
  );
}

/** Takes the person through one questionnaire. Closed while `testId` is empty. */
export default function AssessmentModal({ testId, onClose }) {
  return testId ? <Session key={testId} testId={testId} onClose={onClose} /> : null;
}
