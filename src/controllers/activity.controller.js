const ActivityService = require('../services/activityService');

// Récupérer les activités récentes
const getRecentActivities = async (req, res, next) => {
  try {
    const { limit = 50, userId, action, severity, dateFrom, dateTo } = req.query;
    
    const filters = {};
    if (userId) filters.userId = userId;
    if (action) filters.action = action;
    if (severity) filters.severity = severity;
    if (dateFrom) filters.dateFrom = new Date(dateFrom);
    if (dateTo) filters.dateTo = new Date(dateTo);

    const activities = await ActivityService.getRecentActivities(parseInt(limit), filters);
    
    res.json({ 
      success: true, 
      data: activities,
      count: activities.length
    });
  } catch (error) {
    next(error);
  }
};

// Récupérer les statistiques des activités
const getActivityStats = async (req, res, next) => {
  try {
    const { period = '24h' } = req.query;
    
    const stats = await ActivityService.getActivityStats(period);
    
    res.json({ 
      success: true, 
      data: stats,
      period
    });
  } catch (error) {
    next(error);
  }
};

// Logger une activité manuellement (pour les actions spéciales)
const logActivity = async (req, res, next) => {
  try {
    const {
      action,
      description,
      targetId,
      targetType,
      metadata = {},
      severity = 'info'
    } = req.body;

    await ActivityService.log({
      action,
      description,
      userId: req.user.id,
      userEmail: req.user.email,
      userRole: req.user.role,
      targetId,
      targetType,
      metadata,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      severity
    });

    res.json({ 
      success: true, 
      message: 'Activité enregistrée avec succès'
    });
  } catch (error) {
    next(error);
  }
};

// Vider les anciennes activités (maintenance)
const cleanupOldActivities = async (req, res, next) => {
  try {
    const { days = 90 } = req.query;
    const { ActivityLog } = require('../models');
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const deletedCount = await ActivityLog.destroy({
      where: {
        createdAt: {
          [require('sequelize').Sequelize.Op.lt]: cutoffDate
        }
      }
    });

    res.json({ 
      success: true, 
      message: `${deletedCount} activités anciennes supprimées`,
      deletedCount,
      cutoffDate
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecentActivities,
  getActivityStats,
  logActivity,
  cleanupOldActivities
};
