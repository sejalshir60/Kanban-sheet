const mongoose = require('mongoose');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUSES } = require('../utils/constants');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

// Every query includes { user: req.user.id } so a user can only touch their own tasks.
const ownedBy = (req) => ({ _id: req.params.id, user: req.user.id });

// GET /api/tasks?status=&priority=&search=&sort=newest|dueDate|priority
exports.getTasks = asyncHandler(async (req, res) => {
  const { status, priority, search, sort } = req.query;

  const filter = { user: req.user.id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const tasks = await Task.find(filter).sort({ createdAt: -1 });

  if (sort === 'dueDate') {
    // Soonest first; tasks without a due date go last
    const time = (t) => (t.dueDate ? t.dueDate.getTime() : Infinity);
    tasks.sort((a, b) => (time(a) === time(b) ? 0 : time(a) < time(b) ? -1 : 1));
  } else if (sort === 'priority') {
    tasks.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }

  res.json({ success: true, count: tasks.length, tasks });
});

// GET /api/tasks/stats
exports.getStats = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);

  const grouped = await Task.aggregate([
    { $match: { user: userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const stats = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  grouped.forEach(({ _id, count }) => {
    stats[_id] = count;
  });
  stats.total = STATUSES.reduce((sum, s) => sum + stats[s], 0);

  // Overdue = due before today and not finished
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  stats.overdue = await Task.countDocuments({
    user: userId,
    status: { $ne: 'done' },
    dueDate: { $lt: startOfToday },
  });

  res.json({ success: true, stats });
});

// POST /api/tasks
exports.createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({ ...req.body, user: req.user.id });
  res.status(201).json({ success: true, task });
});

// GET /api/tasks/:id
exports.getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne(ownedBy(req));
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, task });
});

// PUT /api/tasks/:id
exports.updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(ownedBy(req), req.body, {
    new: true,
    runValidators: true,
  });
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, task });
});

// PATCH /api/tasks/:id/status  (used when a card is moved between columns)
exports.updateStatus = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(
    ownedBy(req),
    { status: req.body.status },
    { new: true, runValidators: true }
  );
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, task });
});

// DELETE /api/tasks/:id
exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete(ownedBy(req));
  if (!task) throw new ApiError(404, 'Task not found');
  res.json({ success: true, message: 'Task deleted' });
});
