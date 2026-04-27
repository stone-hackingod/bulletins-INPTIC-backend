const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth.middleware');
const roleMiddleware = require('../middlewares/role.middleware');
const {
  getRecentActivities,
  getActivityStats,
  logActivity,
  cleanupOldActivities
} = require('../controllers/activity.controller');

// Routes publiques (pour les logs système)
router.post('/log', logActivity); // Pour les logs automatiques sans auth

// Routes protégées - Admin et Secrétariat uniquement
router.get('/recent', 
  authMiddleware, 
  roleMiddleware('admin', 'secretariat'), 
  getRecentActivities
);

router.get('/stats', 
  authMiddleware, 
  roleMiddleware('admin', 'secretariat'), 
  getActivityStats
);

router.post('/manual-log', 
  authMiddleware, 
  roleMiddleware('admin', 'secretariat'), 
  logActivity
);

// Route maintenance - Admin uniquement
router.delete('/cleanup', 
  authMiddleware, 
  roleMiddleware('admin'), 
  cleanupOldActivities
);

module.exports = router;
