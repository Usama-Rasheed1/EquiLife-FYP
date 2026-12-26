const User = require('../models/User');
const Gamification = require('../models/Gamification');
const challenges = require('../data/challenges');
const AppError = require('../utils/AppError');
const { DAY_MS, toDayKey } = require('../utils/dateUtils');

const byId = new Map(challenges.map((c) => [c.id, c]));

const getOrCreateProfile = (userId) =>
  Gamification.findOneAndUpdate({ userId }, { $setOnInsert: { userId } }, { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true });

const findActive = (profile, challengeId) => {
  const challenge = profile.activeChallenges.find((c) => c.challengeId === challengeId);
  if (!challenge) throw new AppError(400, 'NOT_ACTIVE', 'You have not started this challenge.');
  return challenge;
};

/** POST /api/gamification/init */
exports.init = async (req, res) => {
  res.json({ ok: true, profile: await getOrCreateProfile(req.user.id) });
};

/** GET /api/gamification/profile. User.totalPoints is the real total; the profile only mirrors it. */
exports.getProfile = async (req, res) => {
  const [profile, user] = await Promise.all([getOrCreateProfile(req.user.id), User.findById(req.user.id).select('totalPoints').lean()]);
  const userXP = user?.totalPoints || 0;
  profile.totalPoints = userXP;
  res.json({ ok: true, profile, userXP });
};

/** GET /api/gamification/challenges */
exports.listChallenges = (req, res) => res.json({ ok: true, challenges });

/** POST /api/gamification/challenge/start */
exports.startChallenge = async (req, res) => {
  const challenge = byId.get(req.valid.body.challengeId);
  if (!challenge) throw new AppError(404, 'NOT_FOUND', 'That challenge does not exist.');
  const profile = await getOrCreateProfile(req.user.id);
  if (profile.activeChallenges.some((c) => c.challengeId === challenge.id)) throw new AppError(409, 'ALREADY_ACTIVE', 'You already started this challenge.');
  if (profile.completedChallenges.some((c) => c.challengeId === challenge.id)) throw new AppError(409, 'ALREADY_COMPLETED', 'You already completed this challenge.');

  profile.activeChallenges.push({
    challengeId: challenge.id,
    startedAt: new Date(),
    currentProgress: 0,
    totalDays: challenge.totalDays,
    title: challenge.title,
    xp: challenge.xp,
  });
  await profile.save();
  res.status(201).json({ ok: true, message: 'Challenge started', profile });
};

function bumpStreak(streak, now) {
  const last = streak.lastActivity ? toDayKey(streak.lastActivity) : null;
  if (last === toDayKey(now)) return; // a second challenge on the same day
  streak.current = last === toDayKey(new Date(now - DAY_MS)) ? streak.current + 1 : 1;
  streak.longest = Math.max(streak.longest, streak.current);
  streak.lastActivity = now;
}

/** POST /api/gamification/challenge/update: checks in for today, and finishes the challenge on its last day */
exports.updateProgress = async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  const challenge = findActive(profile, req.valid.body.challengeId);
  const now = new Date();
  if (challenge.lastUpdateDate && toDayKey(challenge.lastUpdateDate) === toDayKey(now)) {
    throw new AppError(409, 'ALREADY_UPDATED_TODAY', 'You already checked in today. Come back tomorrow.');
  }

  challenge.currentProgress += 1;
  challenge.lastUpdateDate = now;
  bumpStreak(profile.streak, now);

  const isCompleted = challenge.currentProgress >= challenge.totalDays;
  const pointsEarned = isCompleted ? (byId.get(challenge.challengeId)?.xp ?? 0) : 0;
  const snapshot = challenge.toObject();
  if (isCompleted) {
    profile.completedChallenges.push({ challengeId: challenge.challengeId, completedAt: now, pointsEarned, title: challenge.title });
    profile.activeChallenges.pull(challenge._id);
    profile.totalPoints += pointsEarned;
  }
  // Fails if another request changed the profile meanwhile, so points are awarded once.
  await profile.save();
  if (pointsEarned) await User.updateOne({ _id: req.user.id }, { $inc: { totalPoints: pointsEarned } });

  res.json({ ok: true, message: isCompleted ? 'Challenge completed!' : 'Progress updated', challenge: snapshot, isCompleted, pointsEarned, profile });
};

/** POST /api/gamification/challenge/delete */
exports.deleteChallenge = async (req, res) => {
  const profile = await getOrCreateProfile(req.user.id);
  profile.activeChallenges.pull(findActive(profile, req.valid.body.challengeId)._id);
  await profile.save();
  res.json({ ok: true, message: 'Challenge removed', profile });
};

/** GET /api/gamification/leaderboard */
exports.leaderboard = async (req, res) => {
  const users = await User.find({ role: 'user', totalPoints: { $gt: 0 } }).select('fullName totalPoints').sort({ totalPoints: -1, _id: 1 }).limit(10).lean();
  res.json({
    ok: true,
    leaderboard: users.map((user, index) => ({
      id: user._id,
      rank: index + 1,
      name: user.fullName || 'Anonymous User',
      points: user.totalPoints,
      xp: user.totalPoints,
      avatar: '/user.jpg',
    })),
  });
};

/** GET /api/gamification/rank */
exports.rank = async (req, res) => {
  const user = await User.findById(req.user.id).select('totalPoints').lean();
  const totalPoints = user?.totalPoints || 0;
  const ahead = await User.countDocuments({ role: 'user', totalPoints: { $gt: totalPoints } });
  res.json({ ok: true, rank: ahead + 1, totalPoints });
};
