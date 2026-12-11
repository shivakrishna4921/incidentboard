const Incident = require('../models/Incident');
const { SEVERITIES, STATUSES } = require('../utils/constants');

const getDashboardStats = async () => {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        bySeverity: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        totalCount: [{ $count: 'count' }],
        recent: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          {
            $lookup: {
              from: 'users',
              localField: 'createdBy',
              foreignField: '_id',
              as: 'creator',
            },
          },
          { $unwind: { path: '$creator', preserveNullAndEmptyArrays: true } },
          {
            $project: {
              title: 1,
              service: 1,
              severity: 1,
              status: 1,
              createdAt: 1,
              createdBy: {
                _id: '$creator._id',
                name: '$creator.name',
              },
            },
          },
        ],
      },
    },
  ]);

  const bySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  for (const row of result.bySeverity) {
    if (row._id in bySeverity) bySeverity[row._id] = row.count;
  }

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of result.byStatus) {
    if (row._id in byStatus) byStatus[row._id] = row.count;
  }

  return {
    total: result.totalCount[0]?.count || 0,
    bySeverity,
    byStatus,
    recent: result.recent,
  };
};

module.exports = { getDashboardStats };
