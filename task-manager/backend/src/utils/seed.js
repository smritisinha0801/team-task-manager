require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');

async function run() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URL;
  await mongoose.connect(uri);
  console.log('connected');

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Alice Admin',
    email: 'admin@example.com',
    password: 'password123',
    role: 'Admin',
  });
  const member1 = await User.create({
    name: 'Bob Member',
    email: 'bob@example.com',
    password: 'password123',
    role: 'Member',
  });
  const member2 = await User.create({
    name: 'Carol Member',
    email: 'carol@example.com',
    password: 'password123',
    role: 'Member',
  });

  const project = await Project.create({
    name: 'Launch v1',
    description: 'Get the MVP shipped',
    owner: admin._id,
    members: [
      { user: admin._id, role: 'Admin' },
      { user: member1._id, role: 'Member' },
      { user: member2._id, role: 'Member' },
    ],
  });

  const now = Date.now();
  const day = 86400000;

  await Task.create([
    {
      title: 'Set up CI/CD',
      project: project._id,
      assignee: member1._id,
      createdBy: admin._id,
      status: 'In Progress',
      priority: 'High',
      dueDate: new Date(now + 3 * day),
    },
    {
      title: 'Design landing page',
      project: project._id,
      assignee: member2._id,
      createdBy: admin._id,
      status: 'Todo',
      priority: 'Medium',
      dueDate: new Date(now - 1 * day), // overdue
    },
    {
      title: 'Write API docs',
      project: project._id,
      assignee: member1._id,
      createdBy: admin._id,
      status: 'Done',
      priority: 'Low',
    },
    {
      title: 'Plan beta rollout',
      project: project._id,
      assignee: null,
      createdBy: admin._id,
      status: 'Todo',
      priority: 'Medium',
      dueDate: new Date(now + 14 * day),
    },
  ]);

  console.log('seeded users:');
  console.log('  admin@example.com / password123  (Admin)');
  console.log('  bob@example.com   / password123  (Member)');
  console.log('  carol@example.com / password123  (Member)');
  await mongoose.disconnect();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
