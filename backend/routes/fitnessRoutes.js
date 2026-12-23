const router = require('express').Router();
const controller = require('../controllers/fitnessController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { fitness, params } = require('../validation/schemas');

const id = validate({ params: params('id') });

router.get('/predefined', controller.getPredefinedExercises);

router.use(verifyToken);
router.get('/custom', controller.getCustomExercises);
router.post('/custom', validate({ body: fitness.create }), controller.createCustomExercise);
router.put('/custom/:id', id, validate({ body: fitness.update }), controller.updateCustomExercise);
router.delete('/custom/:id', id, controller.deleteCustomExercise);

router.post('/log', validate({ body: fitness.log }), controller.addExerciseLog);
router.get('/logs/week', validate({ query: fitness.week }), controller.getExerciseLogsByWeek);
router.put('/log/:id', id, validate({ body: fitness.updateLog }), controller.updateExerciseLog);
router.delete('/log/:id', id, controller.deleteExerciseLog);

module.exports = router;
