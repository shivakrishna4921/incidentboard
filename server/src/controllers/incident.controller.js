const asyncHandler = require('../utils/asyncHandler');
const incidentService = require('../services/incidentService');

const listIncidents = asyncHandler(async (req, res) => {
  const data = await incidentService.listIncidents(req.validatedQuery);
  res.json({ success: true, ...data });
});

const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident(req.body, req.user._id);
  res.status(201).json({ success: true, incident });
});

const getIncident = asyncHandler(async (req, res) => {
  const data = await incidentService.getIncidentDetail(req.params.id);
  res.json({ success: true, ...data });
});

const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident(
    req.params.id,
    req.body,
    req.user,
  );
  res.json({ success: true, incident });
});

const deleteIncident = asyncHandler(async (req, res) => {
  await incidentService.deleteIncident(req.params.id, req.user);
  res.json({ success: true, message: 'Incident deleted' });
});

const addComment = asyncHandler(async (req, res) => {
  const comment = await incidentService.addComment(
    req.params.id,
    req.body.body,
    req.user._id,
  );
  res.status(201).json({ success: true, comment });
});

module.exports = {
  listIncidents,
  createIncident,
  getIncident,
  updateIncident,
  deleteIncident,
  addComment,
};
