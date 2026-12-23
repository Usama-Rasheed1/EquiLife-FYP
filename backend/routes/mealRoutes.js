const router = require('express').Router();
const controller = require('../controllers/mealController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { food, params } = require('../validation/schemas');

const id = validate({ params: params('id') });

router.use(verifyToken);
router.post('/log', validate({ body: food.log }), controller.logMeal);
router.get('/daily', validate({ query: food.day }), controller.getDailyLog);
router.get('/history', validate({ query: food.history }), controller.getHistory);
router.put('/:id', id, validate({ body: food.quantity }), controller.updateMeal);
router.delete('/:id', id, controller.deleteMeal);

module.exports = router;
