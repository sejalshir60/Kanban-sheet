const Joi = require('joi');
const { STATUSES, PRIORITIES } = require('../utils/constants');

const register = Joi.object({
  name: Joi.string().trim().min(2).max(50).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(6).max(72).required(),
});

const login = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
});

const taskFields = {
  title: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().max(500).allow(''),
  status: Joi.string().valid(...STATUSES),
  priority: Joi.string().valid(...PRIORITIES),
  dueDate: Joi.date().iso().allow(null),
};

const createTask = Joi.object({
  ...taskFields,
  title: taskFields.title.required(),
});

// Partial update: any subset of fields, but at least one
const updateTask = Joi.object(taskFields).min(1);

const updateStatus = Joi.object({
  status: taskFields.status.required(),
});

const listQuery = Joi.object({
  status: Joi.string().valid(...STATUSES),
  priority: Joi.string().valid(...PRIORITIES),
  search: Joi.string().trim().max(100).allow(''),
  sort: Joi.string().valid('newest', 'dueDate', 'priority').default('newest'),
});

module.exports = { register, login, createTask, updateTask, updateStatus, listQuery };
