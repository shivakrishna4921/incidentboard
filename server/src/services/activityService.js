const Activity = require('../models/Activity');

const recordActivity = async ({ incidentId, actorId, type, meta = {} }) => {
  return Activity.create({
    incident: incidentId,
    actor: actorId,
    type,
    meta,
  });
};

module.exports = { recordActivity };
