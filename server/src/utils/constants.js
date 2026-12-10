const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Investigating', 'Resolved'];
const ROLES = ['engineer', 'admin'];

const ACTIVITY_TYPES = [
  'created',
  'status_changed',
  'comment_added',
  'updated',
];

const ALLOWED_TRANSITIONS = {
  Open: ['Investigating', 'Resolved'],
  Investigating: ['Open', 'Resolved'],
  Resolved: ['Open', 'Investigating'],
};

module.exports = {
  SEVERITIES,
  STATUSES,
  ROLES,
  ACTIVITY_TYPES,
  ALLOWED_TRANSITIONS,
};
