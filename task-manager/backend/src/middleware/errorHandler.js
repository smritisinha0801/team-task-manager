module.exports = (err, req, res, next) => {
  console.error('[ERROR]', err);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id format' });
  }
  // Duplicate key (unique index)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    return res.status(409).json({ message: `${field} already exists` });
  }
  // Mongoose validation
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => ({
        field: e.path,
        msg: e.message,
      })),
    });
  }

  const status = err.statusCode || 500;
  res.status(status).json({ message: err.message || 'Server error' });
};
