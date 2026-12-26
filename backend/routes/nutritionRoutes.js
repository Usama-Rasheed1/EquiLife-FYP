const router = require('express').Router();
const controller = require('../controllers/nutritionController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { diet } = require('../validation/schemas');

router.use(verifyToken);
router.get('/', controller.getTodayDiet);
router.post('/', validate({ body: diet.save }), controller.saveTodayDiet);
router.get('/history', validate({ query: diet.history }), controller.getHistory);

module.exports = router;
