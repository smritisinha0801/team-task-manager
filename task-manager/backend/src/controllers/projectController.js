const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');

// GET /api/projects — list projects the user owns or is a member of
exports.listProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
    })
      .populate('owner', 'name email')
      .populate('members.user', 'name email')
      .sort('-createdAt');
    res.json({ projects });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects — only global Admins can create projects
exports.createProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const project = await Project.create({
      name,
      description,
      owner: req.user._id,
      members: [{ user: req.user._id, role: 'Admin' }],
    });
    await project.populate('owner', 'name email');
    await project.populate('members.user', 'name email');
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
};

// GET /api/projects/:id
exports.getProject = async (req, res, next) => {
  try {
    await req.project.populate('owner', 'name email');
    await req.project.populate('members.user', 'name email');
    res.json({
      project: req.project,
      isProjectAdmin: req.isProjectAdmin,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/projects/:id — project admins only
exports.updateProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (name !== undefined) req.project.name = name;
    if (description !== undefined) req.project.description = description;
    await req.project.save();
    res.json({ project: req.project });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/projects/:id — owner only
exports.deleteProject = async (req, res, next) => {
  try {
    if (req.project.owner.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Only the project owner can delete it' });
    }
    await Task.deleteMany({ project: req.project._id });
    await req.project.deleteOne();
    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /api/projects/:id/members — project admins add members
exports.addMember = async (req, res, next) => {
  try {
    const { userId, email, role = 'Member' } = req.body;

    let user;
    if (userId) user = await User.findById(userId);
    else if (email) user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (
      req.project.owner.toString() === user._id.toString() ||
      req.project.members.some((m) => m.user.toString() === user._id.toString())
    ) {
      return res.status(409).json({ message: 'User is already a member' });
    }

    req.project.members.push({ user: user._id, role });
    await req.project.save();
    await req.project.populate('members.user', 'name email');
    res.status(201).json({ project: req.project });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/projects/:id/members/:userId — project admins remove members (not owner)
exports.removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (req.project.owner.toString() === userId) {
      return res.status(400).json({ message: 'Cannot remove the project owner' });
    }
    req.project.members = req.project.members.filter(
      (m) => m.user.toString() !== userId
    );
    await req.project.save();
    res.json({ project: req.project });
  } catch (err) {
    next(err);
  }
};
