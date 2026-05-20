const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Project = require('../models/Project');

// Verify JWT and attach req.user
exports.protect = async (req, res, next) => {
  try {
    let token;
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) token = auth.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Not authenticated' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'User no longer exists' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Restrict by global role (e.g. only platform Admins)
exports.requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: insufficient role' });
  }
  next();
};

// Load a project from :id or :projectId param and attach to req.project.
// Verifies the caller has access. Sets req.isProjectAdmin.
exports.loadProject = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.params.id;
    if (!projectId) {
      return res.status(400).json({ message: 'Project id required' });
    }

    const project = await Project.findById(projectId);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (!project.hasAccess(req.user._id)) {
      return res.status(403).json({ message: 'No access to this project' });
    }

    req.project = project;
    req.isProjectAdmin = project.isAdmin(req.user._id);
    next();
  } catch (err) {
    next(err);
  }
};

// Require the caller to be Admin on the loaded project
exports.requireProjectAdmin = (req, res, next) => {
  if (!req.isProjectAdmin) {
    return res
      .status(403)
      .json({ message: 'Forbidden: project admin role required' });
  }
  next();
};
