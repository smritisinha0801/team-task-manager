const Task = require('../models/Task');
const Project = require('../models/Project');

// GET /api/projects/:projectId/tasks
exports.listProjectTasks = async (req, res, next) => {
  try {
    const { status, assignee } = req.query;
    const filter = { project: req.project._id };
    if (status) filter.status = status;
    if (assignee) filter.assignee = assignee;

    const tasks = await Task.find(filter)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .sort('-createdAt');
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/:projectId/tasks — project admins create tasks
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, assignee, status, priority, dueDate } = req.body;

    // If assigning, the assignee must be a member of the project
    if (assignee) {
      const isMember =
        req.project.owner.toString() === assignee ||
        req.project.members.some((m) => m.user.toString() === assignee);
      if (!isMember) {
        return res
          .status(400)
          .json({ message: 'Assignee must be a member of the project' });
      }
    }

    const task = await Task.create({
      title,
      description,
      project: req.project._id,
      assignee: assignee || null,
      createdBy: req.user._id,
      status: status || 'Todo',
      priority: priority || 'Medium',
      dueDate: dueDate || null,
    });

    await task.populate('assignee', 'name email');
    await task.populate('createdBy', 'name email');
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/:id
exports.getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .populate('project', 'name owner members');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project._id);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({ message: 'No access' });
    }
    res.json({ task, isProjectAdmin: project.isAdmin(req.user._id) });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tasks/:id
// - Project admins can edit any field
// - Assignee (Member) can only update status of their own task
exports.updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({ message: 'No access' });
    }

    const isAdmin = project.isAdmin(req.user._id);
    const isAssignee =
      task.assignee && task.assignee.toString() === req.user._id.toString();

    if (!isAdmin) {
      // Members can ONLY change status on tasks assigned to them
      if (!isAssignee) {
        return res
          .status(403)
          .json({ message: 'Only assignees or admins can update this task' });
      }
      const allowed = ['status'];
      const requested = Object.keys(req.body);
      const disallowed = requested.filter((k) => !allowed.includes(k));
      if (disallowed.length) {
        return res.status(403).json({
          message: `Members can only update: ${allowed.join(', ')}`,
          disallowed,
        });
      }
    }

    const fields = ['title', 'description', 'status', 'priority', 'dueDate', 'assignee'];
    for (const f of fields) {
      if (req.body[f] !== undefined) task[f] = req.body[f] === '' ? null : req.body[f];
    }
    await task.save();
    await task.populate('assignee', 'name email');
    await task.populate('createdBy', 'name email');
    res.json({ task });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tasks/:id — project admins only
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const project = await Project.findById(task.project);
    if (!project || !project.isAdmin(req.user._id)) {
      return res
        .status(403)
        .json({ message: 'Only project admins can delete tasks' });
    }
    await task.deleteOne();
    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/mine — all tasks assigned to current user
exports.myTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ assignee: req.user._id })
      .populate('project', 'name')
      .sort({ dueDate: 1, createdAt: -1 });
    res.json({ tasks });
  } catch (err) {
    next(err);
  }
};

// GET /api/dashboard — aggregated stats for the current user
exports.dashboard = async (req, res, next) => {
  try {
    // All projects the user is part of
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
    }).select('_id name');
    const projectIds = projects.map((p) => p._id);

    // Tasks assigned to me across those projects
    const myTasks = await Task.find({
      assignee: req.user._id,
      project: { $in: projectIds },
    }).populate('project', 'name');

    const now = new Date();
    const byStatus = { Todo: 0, 'In Progress': 0, Done: 0 };
    let overdue = 0;
    const overdueTasks = [];

    for (const t of myTasks) {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      if (t.dueDate && new Date(t.dueDate) < now && t.status !== 'Done') {
        overdue++;
        overdueTasks.push(t);
      }
    }

    // Org-wide counts for projects the user belongs to
    const allTasks = await Task.find({ project: { $in: projectIds } });
    const projectStatus = { Todo: 0, 'In Progress': 0, Done: 0 };
    for (const t of allTasks) {
      projectStatus[t.status] = (projectStatus[t.status] || 0) + 1;
    }

    res.json({
      projectCount: projects.length,
      myTaskCount: myTasks.length,
      myByStatus: byStatus,
      overdueCount: overdue,
      overdueTasks,
      projectTaskTotals: projectStatus,
      projects,
    });
  } catch (err) {
    next(err);
  }
};
