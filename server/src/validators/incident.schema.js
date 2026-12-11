const Joi = require('joi');
const { SEVERITIES, STATUSES } = require('../utils/constants');

const createIncidentSchema = Joi.object({
  title: Joi.string().trim().min(3).max(140).required(),
  description: Joi.string().trim().min(1).max(4000).required(),
  service: Joi.string().trim().min(1).max(80).required(),
  severity: Joi.string()
    .valid(...SEVERITIES)
    .default('Medium'),
  status: Joi.string()
    .valid(...STATUSES)
    .default('Open'),
});

const updateIncidentSchema = Joi.object({
  title: Joi.string().trim().min(3).max(140),
  description: Joi.string().trim().min(1).max(4000),
  service: Joi.string().trim().min(1).max(80),
  severity: Joi.string().valid(...SEVERITIES),
  status: Joi.string().valid(...STATUSES),
}).min(1);

const commentSchema = Joi.object({
  body: Joi.string().trim().min(1).max(2000).required(),
});

const listIncidentsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  severity: Joi.string().valid(...SEVERITIES, ''),
  status: Joi.string().valid(...STATUSES, ''),
  service: Joi.string().trim().max(80).allow(''),
  q: Joi.string().trim().max(140).allow(''),
});

module.exports = {
  createIncidentSchema,
  updateIncidentSchema,
  commentSchema,
  listIncidentsQuerySchema,
};
