const User = require('../models/User');

// GET /api/users — list all users (authenticated). Used for picking assignees / members.
exports.listUsers = async (req, res, next) => {
  try {
    const { q } = req.query;
    const filter = q
      ? { $or: [{ name: new RegExp(q, 'i') }, { email: new RegExp(q, 'i') }] }
      : {};
    const users = await User.find(filter).select('name email role').limit(50);
    res.json({ users });
  } catch (err) {
    next(err);
  }
};
