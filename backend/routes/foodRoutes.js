const router = require('express').Router();
const controller = require('../controllers/foodController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { food } = require('../validation/schemas');

router.get('/predefined', controller.getPredefinedFoods);
router.get('/custom', verifyToken, controller.getCustomFoods);
router.post('/custom', verifyToken, validate({ body: food.custom }), controller.createCustomFood);

module.exports = router;
