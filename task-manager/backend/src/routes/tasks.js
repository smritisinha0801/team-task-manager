const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const ctrl = require('../controllers/taskController');

router.use(protect);

router.get('/mine', ctrl.myTasks);
router.get('/dashboard', ctrl.dashboard);

router.get('/:id', ctrl.getTask);
router.patch(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 2, max: 200 }),
    body('status').optional().isIn(['Todo', 'In Progress', 'Done']),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    body('dueDate').optional({ nullable: true }).isISO8601(),
  ],
  validate,
  ctrl.updateTask
);
router.delete('/:id', ctrl.deleteTask);

module.exports = router;
