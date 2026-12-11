const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createIncidentSchema,
  updateIncidentSchema,
  commentSchema,
  listIncidentsQuerySchema,
} = require('../validators/incident.schema');
const {
  listIncidents,
  createIncident,
  getIncident,
  updateIncident,
  deleteIncident,
  addComment,
} = require('../controllers/incident.controller');

router.use(protect);

router
  .route('/')
  .get(validate(listIncidentsQuerySchema, 'query'), listIncidents)
  .post(validate(createIncidentSchema), createIncident);

router
  .route('/:id')
  .get(getIncident)
  .put(validate(updateIncidentSchema), updateIncident)
  .delete(deleteIncident);

router.post('/:id/comments', validate(commentSchema), addComment);

module.exports = router;
