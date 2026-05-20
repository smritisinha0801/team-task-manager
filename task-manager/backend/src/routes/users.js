const router = require('express').Router();
const { protect } = require('../middleware/auth');
const ctrl = require('../controllers/userController');

router.get('/', protect, ctrl.listUsers);

module.exports = router;
