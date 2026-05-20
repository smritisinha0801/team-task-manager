const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const {
  protect,
  requireRole,
  loadProject,
  requireProjectAdmin,
} = require('../middleware/auth');
const ctrl = require('../controllers/projectController');
const taskCtrl = require('../controllers/taskController');

router.use(protect);

router.get('/', ctrl.listProjects);

router.post(
  '/',
  requireRole('Admin'),
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name 2-100'),
    body('description').optional().isLength({ max: 1000 }),
  ],
  validate,
  ctrl.createProject
);

router.get('/:id', loadProject, ctrl.getProject);

router.patch(
  '/:id',
  loadProject,
  requireProjectAdmin,
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('description').optional().isLength({ max: 1000 }),
  ],
  validate,
  ctrl.updateProject
);

router.delete('/:id', loadProject, ctrl.deleteProject);

router.post(
  '/:id/members',
  loadProject,
  requireProjectAdmin,
  [body('role').optional().isIn(['Admin', 'Member'])],
  validate,
  ctrl.addMember
);

router.delete(
  '/:id/members/:userId',
  loadProject,
  requireProjectAdmin,
  ctrl.removeMember
);

// Tasks nested under project
router.get('/:projectId/tasks', loadProject, taskCtrl.listProjectTasks);

router.post(
  '/:projectId/tasks',
  loadProject,
  requireProjectAdmin,
  [
    body('title').trim().isLength({ min: 2, max: 200 }),
    body('status').optional().isIn(['Todo', 'In Progress', 'Done']),
    body('priority').optional().isIn(['Low', 'Medium', 'High']),
    body('dueDate').optional({ nullable: true }).isISO8601(),
  ],
  validate,
  taskCtrl.createTask
);

module.exports = router;
