const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Per-project role. Project owner is always Admin in this project.
    role: { type: String, enum: ['Admin', 'Member'], default: 'Member' },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: { type: [memberSchema], default: [] },
  },
  { timestamps: true }
);

// Helper: is the given userId allowed to view this project?
projectSchema.methods.hasAccess = function (userId) {
  const idStr = userId.toString();
  if (this.owner.toString() === idStr) return true;
  return this.members.some((m) => m.user.toString() === idStr);
};

// Helper: is the user an admin on this project? (owner OR member with Admin role)
projectSchema.methods.isAdmin = function (userId) {
  const idStr = userId.toString();
  if (this.owner.toString() === idStr) return true;
  return this.members.some(
    (m) => m.user.toString() === idStr && m.role === 'Admin'
  );
};

module.exports = mongoose.model('Project', projectSchema);
