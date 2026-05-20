const User = require('../models/User');
const { signToken } = require('../utils/token');

exports.signup = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Email already in use' });

    // Allow first user to bootstrap as Admin if requested; otherwise Member.
    const count = await User.countDocuments();
    const finalRole =
      count === 0 ? 'Admin' : role === 'Admin' ? 'Admin' : 'Member';

    const user = await User.create({ name, email, password, role: finalRole });
    const token = signToken(user._id);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = signToken(user._id);
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
};

exports.me = async (req, res) => {
  res.json({ user: req.user });
};
