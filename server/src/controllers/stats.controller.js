const asyncHandler = require('../utils/asyncHandler');
const { getDashboardStats } = require('../services/statsService');

const getStats = asyncHandler(async (req, res) => {
  const stats = await getDashboardStats();
  res.json({ success: true, stats });
});

module.exports = { getStats };
