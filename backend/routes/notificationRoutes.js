const router = require('express').Router();
const controller = require('../controllers/notificationController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { page, params } = require('../validation/schemas');

router.use(verifyToken);
router.get('/', validate({ query: page(100, 50) }), controller.getNotifications);
router.get('/unreadCount', controller.getUnreadCount);
router.post('/init', controller.init);
router.post('/:id/read', validate({ params: params('id') }), controller.markAsRead);

module.exports = router;
