const Incident = require('../models/Incident');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const ApiError = require('../utils/ApiError');
const { ALLOWED_TRANSITIONS } = require('../utils/constants');
const { recordActivity } = require('./activityService');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const assertCanModify = (incident, user) => {
  const isOwner = incident.createdBy.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not allowed to modify this incident');
  }
};

const listIncidents = async (query) => {
  const { page = 1, limit = 10, severity, status, service, q } = query;
  const filter = {};

  if (severity) filter.severity = severity;
  if (status) filter.status = status;
  if (service) filter.service = new RegExp(`^${escapeRegex(service)}$`, 'i');
  if (q) filter.title = new RegExp(escapeRegex(q), 'i');

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
};

const createIncident = async (payload, userId) => {
  const incident = await Incident.create({
    ...payload,
    createdBy: userId,
    resolvedAt: payload.status === 'Resolved' ? new Date() : null,
  });

  await recordActivity({
    incidentId: incident._id,
    actorId: userId,
    type: 'created',
    meta: { severity: incident.severity, status: incident.status },
  });

  return incident.populate('createdBy', 'name email');
};

const getIncidentDetail = async (incidentId) => {
  const incident = await Incident.findById(incidentId).populate(
    'createdBy',
    'name email',
  );
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const [comments, timeline] = await Promise.all([
    Comment.find({ incident: incidentId })
      .populate('author', 'name email')
      .sort({ createdAt: 1 }),
    Activity.find({ incident: incidentId })
      .populate('actor', 'name email')
      .sort({ createdAt: 1 }),
  ]);

  return { incident, comments, timeline };
};

const updateIncident = async (incidentId, updates, user) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  assertCanModify(incident, user);

  const prevStatus = incident.status;
  const nextStatus = updates.status;

  if (nextStatus && nextStatus !== prevStatus) {
    const allowed = ALLOWED_TRANSITIONS[prevStatus] || [];
    if (!allowed.includes(nextStatus)) {
      throw new ApiError(
        409,
        `Cannot transition status from ${prevStatus} to ${nextStatus}`,
      );
    }
    updates.resolvedAt = nextStatus === 'Resolved' ? new Date() : null;
  }

  const changedFields = Object.keys(updates).filter(
    (key) => key !== 'resolvedAt' && incident[key] !== updates[key],
  );

  if (changedFields.length === 0) {
    return incident.populate('createdBy', 'name email');
  }

  Object.assign(incident, updates);
  await incident.save();

  if (nextStatus && nextStatus !== prevStatus) {
    await recordActivity({
      incidentId: incident._id,
      actorId: user._id,
      type: 'status_changed',
      meta: { from: prevStatus, to: nextStatus },
    });
  }

  const nonStatusFields = changedFields.filter((f) => f !== 'status');
  if (nonStatusFields.length > 0) {
    await recordActivity({
      incidentId: incident._id,
      actorId: user._id,
      type: 'updated',
      meta: { fields: nonStatusFields },
    });
  }

  return incident.populate('createdBy', 'name email');
};

const deleteIncident = async (incidentId, user) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  assertCanModify(incident, user);

  await Promise.all([
    Comment.deleteMany({ incident: incidentId }),
    Activity.deleteMany({ incident: incidentId }),
    Incident.deleteOne({ _id: incidentId }),
  ]);
};

const addComment = async (incidentId, body, userId) => {
  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found');
  }

  const comment = await Comment.create({
    incident: incidentId,
    author: userId,
    body,
  });

  await recordActivity({
    incidentId,
    actorId: userId,
    type: 'comment_added',
    meta: { commentId: comment._id },
  });

  return comment.populate('author', 'name email');
};

module.exports = {
  listIncidents,
  createIncident,
  getIncidentDetail,
  updateIncident,
  deleteIncident,
  addComment,
};
