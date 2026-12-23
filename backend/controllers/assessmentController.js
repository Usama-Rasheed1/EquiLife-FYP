const Assessment = require('../models/Assessment');
const AssessmentResult = require('../models/AssessmentResult');
const AssessmentAttempt = require('../models/AssessmentAttempt');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { getWeekStartDate, getDayOfWeek, toDayKey } = require('../utils/dateUtils');
const { paginate } = require('../utils/pagination');
const { GOAL_TYPE, scoreAnswers } = require('../services/assessmentScoring');
const weekly = require('../services/weeklySummary');
const { predictTrend } = require('../services/trendPredictor');
const { callOpenRouter } = require('../services/openrouterService');
const goalController = require('./goalController');

const findAssessment = async (ref) => {
  const query = /^[0-9a-fA-F]{24}$/.test(ref) ? { _id: ref } : { $or: [{ shortName: ref }, { name: ref }] };
  const assessment = await Assessment.findOne(query).lean();
  if (!assessment) throw new AppError(404, 'NOT_FOUND', 'Assessment not found');
  return assessment;
};

const latestResult = (userId, assessmentName) =>
  AssessmentResult.findOne({ userId, assessmentName }).sort({ createdAt: -1 }).lean();

/** GET /api/assessments */
exports.getAssessments = async (req, res) => {
  const assessments = await Assessment.find().select('name shortName description scoringType totalQuestions').sort('createdAt').lean();
  res.json({ ok: true, assessments });
};

/** GET /api/assessments/:assessmentId/questions */
exports.getAssessmentQuestions = async (req, res) => {
  const { _id, name, shortName, description, scoringType, totalQuestions, questions } = await findAssessment(req.valid.params.assessmentId);
  res.json({ ok: true, assessment: { _id, name, shortName, description, scoringType, totalQuestions, questions } });
};

/** POST /api/assessments/:assessmentId/submit  { answers: { "0": optionIndex, ... } } */
exports.submitAssessment = async (req, res) => {
  const userId = req.user.id;
  const assessment = await findAssessment(req.valid.params.assessmentId);
  const scored = scoreAnswers(assessment, req.valid.body.answers);
  if (!scored) throw new AppError(400, 'INCOMPLETE_ANSWERS', 'Please answer every question.');

  const now = new Date();
  const dayKey = toDayKey(now);
  const takenToday = () =>
    new AppError(409, 'ALREADY_TAKEN_TODAY', `You have already taken the ${assessment.name} today. You can take it again tomorrow.`);

  // Also covers attempts saved before dayKey existed.
  const startOfDay = new Date(`${dayKey}T00:00:00Z`);
  if (await AssessmentAttempt.exists({ userId, assessmentType: assessment.name, takenAt: { $gte: startOfDay } })) throw takenToday();

  let attempt;
  try {
    attempt = await AssessmentAttempt.create({
      userId,
      assessmentType: assessment.name,
      score: scored.totalScore,
      severity: scored.severityLabel,
      takenAt: now,
      dayKey,
      weekStartDate: getWeekStartDate(now),
      dayOfWeek: getDayOfWeek(now),
    });
  } catch (err) {
    if (err.code === 11000) throw takenToday();
    throw err;
  }

  let result;
  try {
    result = await AssessmentResult.create({
      userId,
      assessmentId: assessment._id,
      assessmentName: assessment.name,
      totalScore: scored.totalScore,
      answers: scored.weights,
      severityLabel: scored.severityLabel,
      needsSupport: scored.needsSupport,
    });
    await weekly.recordScore(userId, assessment.name, scored.totalScore, now);
  } catch (err) {
    // Undo, so the person can try again today.
    await AssessmentAttempt.deleteOne({ _id: attempt._id });
    if (result) await AssessmentResult.deleteOne({ _id: result._id });
    throw err;
  }
  await goalController.updateProgressForGoalType(userId, GOAL_TYPE[assessment.name]);

  res.status(201).json({
    ok: true,
    result: {
      _id: result._id,
      totalScore: result.totalScore,
      severityLabel: result.severityLabel,
      assessmentName: result.assessmentName,
      needsSupport: result.needsSupport,
      createdAt: result.createdAt,
    },
  });
};

/** GET /api/assessments/user/history?page=&limit= */
exports.getUserAssessmentHistory = async (req, res) => {
  const { items, pagination } = await paginate(AssessmentResult, { userId: req.user.id }, req.valid.query, (q) => q.sort({ createdAt: -1 }));
  res.json({ ok: true, results: items, pagination });
};

/** GET /api/assessments/user/latest-scores */
exports.getLatestScores = async (req, res) => {
  const [anxiety, depression, wellbeing] = await Promise.all(['GAD-7', 'PHQ-9', 'GHQ-12'].map((name) => latestResult(req.user.id, name)));
  res.json({ ok: true, latestScores: { anxiety, depression, wellbeing } });
};

/** GET /api/assessments/user/weekly-trends?weeks=5, newest first */
exports.getWeeklyTrends = async (req, res) => {
  const weeks = await weekly.recentWeeks(req.user.id, req.valid.query.weeks);
  res.json({ ok: true, weeklyTrends: weeks.reverse() });
};

/** GET /api/assessments/user/graph-trends: five weeks as parallel arrays, null where nothing was taken */
exports.getGraphTrends = async (req, res) => {
  const weeks = await weekly.recentWeeks(req.user.id, 5);
  // New users still get five slots, so their chart grows from the left.
  for (let n = weeks.length + 1; weeks.length > 0 && n <= 5; n += 1) {
    weeks.push({ weekNumber: n, gadScore: null, phqScore: null, ghqScore: null });
  }
  res.json({
    ok: true,
    graphData: {
      weeks: weeks.map((w) => `Week ${w.weekNumber}`),
      anxiety: weeks.map((w) => w.gadScore),
      depression: weeks.map((w) => w.phqScore),
      wellbeing: weeks.map((w) => w.ghqScore),
    },
  });
};

/** GET /api/assessments/user/trend-prediction */
exports.getTrendPrediction = async (req, res) => {
  res.json({ ok: true, ...(await predictTrend(req.user.id)) });
};

/** POST /api/assessments/user/generate-suggestion. Uses the stored result, not numbers from the client. */
exports.generateSuggestion = async (req, res) => {
  const { assessmentType } = req.valid.body;
  const [result, user] = await Promise.all([
    latestResult(req.user.id, assessmentType),
    User.findById(req.user.id).select('age').lean(),
  ]);
  if (!result) throw new AppError(404, 'NOT_FOUND', 'Take this assessment first.');
  const suggestion = await callOpenRouter({
    assessmentType,
    score: result.totalScore,
    severity: result.severityLabel,
    age: user?.age,
  });
  res.json({ ok: true, suggestion });
};
