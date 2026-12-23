const router = require('express').Router();
const controller = require('../controllers/assessmentController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { assessments, page } = require('../validation/schemas');
const { suggestionLimiter } = require('../middleware/rateLimiters');

const ref = validate({ params: assessments.ref });

// The questions themselves are public.
router.get('/', controller.getAssessments);
router.get('/:assessmentId/questions', ref, controller.getAssessmentQuestions);

router.use(verifyToken);
router.post('/:assessmentId/submit', ref, validate({ body: assessments.submit }), controller.submitAssessment);
router.get('/user/history', validate({ query: page(200, 100) }), controller.getUserAssessmentHistory);
router.get('/user/latest-scores', controller.getLatestScores);
router.get('/user/weekly-trends', validate({ query: assessments.weeks }), controller.getWeeklyTrends);
router.get('/user/graph-trends', controller.getGraphTrends);
router.get('/user/trend-prediction', controller.getTrendPrediction);
router.post('/user/generate-suggestion', suggestionLimiter, validate({ body: assessments.suggestion }), controller.generateSuggestion);

module.exports = router;
