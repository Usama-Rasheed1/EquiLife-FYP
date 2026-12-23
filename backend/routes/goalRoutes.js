const router = require('express').Router();
const controller = require('../controllers/goalController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { goals, params } = require('../validation/schemas');

const goalId = validate({ params: params('goalId') });

router.use(verifyToken);
router.post('/start', validate({ body: goals.start }), controller.startGoal);
router.get('/', controller.getGoals);
router.get('/available', controller.getAvailableGoals);
router.get('/latest-assessments', controller.getLatestAssessments);
router.post('/:goalId/restart', goalId, controller.restartGoal);
router.delete('/:goalId', goalId, controller.endGoal);

module.exports = router;
