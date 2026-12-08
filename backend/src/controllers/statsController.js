const statsService = require('../services/statsService');

async function getDashboardStats(req, res, next) {
  try {
    const stats = await statsService.getDashboardStats(req.user);
    res.status(200).json({
      success: true,
      data: {
        stats,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardStats,
};
