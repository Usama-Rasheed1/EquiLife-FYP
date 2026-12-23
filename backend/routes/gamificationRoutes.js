const router = require('express').Router();
const controller = require('../controllers/gamificationController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { challenge } = require('../validation/schemas');

const body = validate({ body: challenge });

router.use(verifyToken);
router.post('/init', controller.init);
router.get('/profile', controller.getProfile);
router.get('/challenges', controller.listChallenges);
router.post('/challenge/start', body, controller.startChallenge);
router.post('/challenge/update', body, controller.updateProgress);
router.post('/challenge/delete', body, controller.deleteChallenge);
router.get('/leaderboard', controller.leaderboard);
router.get('/rank', controller.rank);

module.exports = router;
