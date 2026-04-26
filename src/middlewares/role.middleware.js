const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      console.log('[RoleMiddleware] ❌ Non authentifié - req.user manquant');
      return res.status(401).json({ success: false, message: 'Non authentifié' });
    }
    
    // Aplatir les rôles si un seul argument tableau est passé
    const flattenedRoles = allowedRoles.length === 1 && Array.isArray(allowedRoles[0]) 
      ? allowedRoles[0] 
      : allowedRoles;
    
    // Normalisation
    const rawRole = req.user.role;
    const userRole = typeof rawRole === 'string' ? rawRole.toLowerCase().trim() : String(rawRole || '').toLowerCase().trim();
    const normalizedAllowedRoles = flattenedRoles.map(r => typeof r === 'string' ? r.toLowerCase().trim() : String(r).toLowerCase().trim());
    
    console.log(`[RoleMiddleware] 👤 User role: "${userRole}" (original: "${rawRole}")`);
    console.log(`[RoleMiddleware] ✅ Allowed roles: ${JSON.stringify(normalizedAllowedRoles)}`);
    
    if (!normalizedAllowedRoles.includes(userRole)) {
      console.log(`[RoleMiddleware] ❌ Accès refusé - rôle "${userRole}" non autorisé`);
      return res.status(403).json({ 
        success: false, 
        message: 'Accès non autorisé',
        debug: { userRole: rawRole, allowedRoles: normalizedAllowedRoles }
      });
    }
    
    console.log('[RoleMiddleware] ✅ Accès autorisé');
    next();
  };
};

module.exports = roleMiddleware;
