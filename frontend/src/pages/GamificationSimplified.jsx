import { useState } from 'react';
import useLoad from '../hooks/useLoad';
import { useToast } from '../hooks/useToast';
import { checkIn, getChallenges, getLeaderboard, getProfile, getRank, leaveChallenge, startChallenge } from '../services/gamificationService';
import { isTodayOnServer } from '../lib/assessments';
import { Badge, Button, ConfirmDialog, EmptyState, Loaded, Meter, PageHeader } from '../components/ui';

const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;

const load = async () => {
  const [{ profile, userXP }, challenges, leaderboard, { rank }] = await Promise.all([getProfile(), getChallenges(), getLeaderboard(), getRank()]);
  const used = new Set([...profile.activeChallenges, ...profile.completedChallenges].map((c) => c.challengeId));
  const byId = new Map(challenges.map((c) => [c.id, c]));
  return {
    points: userXP, rank, streak: profile.streak?.current || 0, leaderboard, userId: profile.userId,
    active: profile.activeChallenges.map((c) => ({ ...c, about: byId.get(c.challengeId)?.description })),
    done: profile.completedChallenges,
    open: challenges.filter((c) => !used.has(c.id)),
  };
};

export default function GamificationSimplified() {
  const state = useLoad(load);
  const toast = useToast();
  const [busy, setBusy] = useState(null);
  const [leaving, setLeaving] = useState(null);

  const attempt = async (id, action) => {
    setBusy(id);
    try {
      toast.done(await action());
    } catch (err) {
      toast.failed(err.message);
    } finally {
      setBusy(null);
      state.reload();
    }
  };
  const doCheckIn = async (challenge) => {
    const { isCompleted, pointsEarned } = await checkIn(challenge.challengeId);
    return isCompleted ? `Challenge finished. You earned ${pointsEarned} points.` : 'Checked in for today';
  };

  return (
    <>
      <PageHeader title="Challenges">Pick something small, check in once a day and earn points when you finish.</PageHeader>
      <Loaded state={state} label="Loading challenges" lines={8}>
        {({ points, rank, streak, leaderboard, active, done, open, userId }) => (
          <div className="grid gap-10 lg:grid-cols-[3fr_2fr] lg:items-start">
            <div className="space-y-10">
              <section aria-labelledby="mine">
                <h2 id="mine" className="heading mb-3">Your challenges</h2>
                {active.length === 0 ? <EmptyState title="You are not in a challenge">Start one below. You can leave at any time.</EmptyState> : (
                  <ul className="divide-y divide-line rounded-panel border border-line bg-surface">
                    {active.map((c) => {
                      const doneToday = isTodayOnServer(c.lastUpdateDate);
                      return (
                        <li key={c.challengeId} className="p-5 sm:p-6">
                          <h3 className="subheading text-lg">{c.title}</h3>
                          <p className="text-ink-soft">{c.about}</p>
                          <p className="mb-1.5 mt-3 text-sm">{c.currentProgress} of {days(c.totalDays)}, worth {c.xp} points</p>
                          <Meter label={c.title} value={c.currentProgress} max={c.totalDays} text={`${c.currentProgress} of ${days(c.totalDays)}`} />
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            {doneToday ? <Badge kind="good">Done for today</Badge> : <Button small busy={busy === c.challengeId} aria-label={`Check in: ${c.title}`} onClick={() => attempt(c.challengeId, () => doCheckIn(c))}>I did it today</Button>}
                            <Button kind="danger-quiet" small aria-label={`Leave: ${c.title}`} onClick={() => setLeaving(c)}>Leave</Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section aria-labelledby="open">
                <h2 id="open" className="heading mb-3">Start a challenge</h2>
                {open.length === 0 && <p className="text-ink-soft">You have taken on every challenge there is.</p>}
                <ul className="divide-y divide-line border-y border-line empty:hidden">
                  {open.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4">
                      <div className="flex-1 basis-64">
                        <h3 className="subheading">{c.title}</h3>
                        <p className="text-ink-soft">{c.description}</p>
                        <p className="text-sm">{days(c.totalDays)}, {c.xp} points</p>
                      </div>
                      <Button kind="secondary" small busy={busy === c.id} aria-label={`Start: ${c.title}`} onClick={() => attempt(c.id, async () => { await startChallenge(c.id); return 'Challenge started'; })}>Start</Button>
                    </li>
                  ))}
                </ul>
              </section>

              {done.length > 0 && (
                <section aria-labelledby="done">
                  <h2 id="done" className="heading mb-3">Finished</h2>
                  <ul className="divide-y divide-line border-y border-line">
                    {done.map((c) => <li key={`${c.challengeId}-${c.completedAt}`} className="flex justify-between gap-4 py-3"><span>{c.title}</span><span className="text-ink-soft">{c.pointsEarned} points</span></li>)}
                  </ul>
                </section>
              )}
            </div>

            <section aria-labelledby="leaders" className="panel lg:sticky lg:top-8">
              <h2 className="heading">You have {points.toLocaleString('en')} points</h2>
              <p className="text-ink-soft">{points > 0 ? `You are number ${rank}.` : 'Finish a challenge to join the list.'}{streak > 1 && ` You have checked in ${streak} days in a row.`}</p>
              <h3 id="leaders" className="subheading mt-6">Top 10</h3>
              {leaderboard.length === 0 ? <p className="text-ink-soft">Nobody has points yet.</p> : (
                <ol className="mt-2 divide-y divide-line">
                  {leaderboard.map((person) => (
                    <li key={person.id} className={`flex items-center gap-3 px-2 py-2.5 ${person.id === userId ? 'bg-sky-soft font-bold' : ''}`}>
                      <span className="w-6 text-center font-bold text-action">{person.rank}</span>
                      <span className="min-w-0 flex-1 truncate">{person.name}{person.id === userId && ' (you)'}</span>
                      <span className="tabular-nums">{person.points.toLocaleString('en')}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>
        )}
      </Loaded>
      <ConfirmDialog open={Boolean(leaving)} onClose={() => setLeaving(null)} title="Leave this challenge?" confirmLabel="Leave challenge" onConfirm={async () => { await leaveChallenge(leaving.challengeId); toast.done('You left the challenge'); state.reload(); }}>
        Your progress in “{leaving?.title}” will be lost.
      </ConfirmDialog>
    </>
  );
}
