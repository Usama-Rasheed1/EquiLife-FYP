const router = require('express').Router();
const controller = require('../controllers/adminController');
const verifyToken = require('../middleware/authMiddleware');
const { requireAdmin, requireSuperAdmin } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');
const { params, page, auth, admin } = require('../validation/schemas');

// Every route below needs at least an admin, so a new route cannot forget the check.
router.use(verifyToken, requireAdmin);

const userId = validate({ params: params('userId') });

router.get('/users', validate({ query: admin.users }), controller.listUsers);
router.patch('/verify-user/:userId', userId, controller.verifyUser);
router.delete('/user/:userId', userId, controller.deleteUser);

router.get('/community/reported-messages', validate({ query: page(200, 50) }), controller.reportedMessages);
router.delete('/community/message/:messageId', validate({ params: params('messageId') }), controller.deleteMessage);

router.get('/admin-users', requireSuperAdmin, validate({ query: admin.users }), controller.listAdmins);
router.post('/admin-user', requireSuperAdmin, validate({ body: auth.register }), controller.createAdmin);
router.delete('/admin-user/:userId', requireSuperAdmin, userId, controller.deleteAdmin);

module.exports = router;
