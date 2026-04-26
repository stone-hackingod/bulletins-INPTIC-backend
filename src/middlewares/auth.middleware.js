const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Utilisateurs de démo pour le mode fallback (quand le backend est injoignable)
const demoUsers = {
  'demo-token-admin': { id: 9991, email: 'admin@inptic.ga', role: 'admin', firstName: 'Admin', lastName: 'INPTIC', active: true },
  'demo-token-teacher': { id: 9992, email: 'teacher@inptic.ga', role: 'teacher', firstName: 'Prof', lastName: 'Enseignant', active: true },
  'demo-token-secretariat': { id: 9993, email: 'secretariat@inptic.ga', role: 'secretariat', firstName: 'Secrétariat', lastName: 'INPTIC', active: true },
  'demo-token-student': { id: 9994, email: 'student@inptic.ga', role: 'student', firstName: 'Étudiant', lastName: 'Demo', active: true }
};

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    console.log('[AuthMiddleware] 🔑 Token reçu:', token ? token.substring(0, 20) + '...' : 'AUCUN');
    
    if (!token) {
      console.log('[AuthMiddleware] ❌ Pas de token');
      throw new Error();
    }

    // Vérifier si c'est un token de démo
    if (demoUsers[token]) {
      console.log('[AuthMiddleware] ✅ Token de démo reconnu:', token);
      req.user = demoUsers[token];
      console.log('[AuthMiddleware] ✅ Utilisateur démo authentifié:', req.user.email, '| Role:', req.user.role);
      return next();
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[AuthMiddleware] ✅ Token JWT décodé:', { id: decoded.id, role: decoded.role });
    
    const user = await User.findByPk(decoded.id);
    
    if (!user) {
      console.log('[AuthMiddleware] ❌ Utilisateur non trouvé en DB pour id:', decoded.id);
      throw new Error();
    }
    
    if (!user.active) {
      console.log('[AuthMiddleware] ❌ Utilisateur inactif:', user.email);
      throw new Error();
    }
    
    console.log('[AuthMiddleware] ✅ Utilisateur authentifié:', user.email, '| Role:', user.role);
    req.user = user;
    next();
  } catch (error) {
    console.log('[AuthMiddleware] ❌ Erreur:', error.message);
    res.status(401).json({ success: false, message: 'Authentification requise' });
  }
};

module.exports = authMiddleware;
