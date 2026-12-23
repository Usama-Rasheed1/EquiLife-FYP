const router = require('express').Router();
const controller = require('../controllers/messageController');
const verifyToken = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { chat, params } = require('../validation/schemas');
const { messageLimiter, reportLimiter } = require('../middleware/rateLimiters');

router.use(verifyToken);

router.post('/', messageLimiter, validate({ body: chat.create }), controller.createMessage);
router.get('/', validate({ query: chat.list }), controller.getMessages);
router.get('/:messageId', validate({ params: params('messageId') }), controller.getMessage);
router.post('/:messageId/report-abuse', reportLimiter, validate({ params: params('messageId') }), controller.reportAbuse);

module.exports = router;
