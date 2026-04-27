const { ActivityLog } = require('../models');

class ActivityService {
  // Logger principal - enregistre une activité
  static async log(data) {
    try {
      const {
        action,
        description,
        userId,
        userEmail,
        userRole,
        targetId,
        targetType,
        metadata = {},
        ipAddress,
        userAgent,
        severity = 'info'
      } = data;

      await ActivityLog.create({
        action,
        description,
        userId,
        userEmail,
        userRole,
        targetId,
        targetType,
        metadata,
        ipAddress,
        userAgent,
        severity
      });

      console.log(`📝 Activité enregistrée: ${action} - ${description}`);
    } catch (error) {
      console.error('❌ Erreur enregistrement activité:', error);
    }
  }

  // Méthodes pratiques pour les actions courantes
  static async logLogin(user, ipAddress, userAgent) {
    return this.log({
      action: 'LOGIN',
      description: `Connexion de ${user.email}`,
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      ipAddress,
      userAgent,
      severity: 'info'
    });
  }

  static async logLogout(user, ipAddress) {
    return this.log({
      action: 'LOGOUT',
      description: `Déconnexion de ${user.email}`,
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      ipAddress,
      severity: 'info'
    });
  }

  static async logCreateStudent(student, creator) {
    return this.log({
      action: 'CREATE_STUDENT',
      description: `Création de l'étudiant ${student.firstName} ${student.lastName} (${student.matricule})`,
      userId: creator?.id,
      userEmail: creator?.email,
      userRole: creator?.role,
      targetId: student.id,
      targetType: 'student',
      metadata: {
        studentId: student.id,
        matricule: student.matricule,
        firstName: student.firstName,
        lastName: student.lastName,
        groupId: student.groupId
      },
      severity: 'info'
    });
  }

  static async logCreateGrade(grade, creator) {
    return this.log({
      action: 'CREATE_GRADE',
      description: `Saisie note ${grade.value}/20 pour ${grade.Student?.firstName} ${grade.Student?.lastName} en ${grade.Subject?.name}`,
      userId: creator?.id,
      userEmail: creator?.email,
      userRole: creator?.role,
      targetId: grade.id,
      targetType: 'grade',
      metadata: {
        gradeId: grade.id,
        studentId: grade.studentId,
        subjectId: grade.subjectId,
        value: grade.value,
        type: grade.type,
        coefficient: grade.coefficient
      },
      severity: 'info'
    });
  }

  static async logUpdateGrade(grade, creator, oldValue) {
    return this.log({
      action: 'UPDATE_GRADE',
      description: `Modification note de ${oldValue}/20 à ${grade.value}/20 pour ${grade.Student?.firstName} ${grade.Student?.lastName}`,
      userId: creator?.id,
      userEmail: creator?.email,
      userRole: creator?.role,
      targetId: grade.id,
      targetType: 'grade',
      metadata: {
        gradeId: grade.id,
        studentId: grade.studentId,
        subjectId: grade.subjectId,
        oldValue,
        newValue: grade.value,
        type: grade.type
      },
      severity: 'warning'
    });
  }

  static async logDeleteStudent(student, deleter) {
    return this.log({
      action: 'DELETE_STUDENT',
      description: `Suppression de l'étudiant ${student.firstName} ${student.lastName} (${student.matricule})`,
      userId: deleter?.id,
      userEmail: deleter?.email,
      userRole: deleter?.role,
      targetId: student.id,
      targetType: 'student',
      metadata: {
        deletedStudent: {
          id: student.id,
          matricule: student.matricule,
          firstName: student.firstName,
          lastName: student.lastName
        }
      },
      severity: 'warning'
    });
  }

  static async logCreateUser(user, creator) {
    return this.log({
      action: 'CREATE_USER',
      description: `Création du compte utilisateur ${user.email} (rôle: ${user.role})`,
      userId: creator?.id,
      userEmail: creator?.email,
      userRole: creator?.role,
      targetId: user.id,
      targetType: 'user',
      metadata: {
        newUserId: user.id,
        newUserEmail: user.email,
        newUserRole: user.role
      },
      severity: 'info'
    });
  }

  static async logExportData(exportType, user, filters = {}) {
    return this.log({
      action: 'EXPORT_DATA',
      description: `Export de données: ${exportType}`,
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      metadata: {
        exportType,
        filters,
        timestamp: new Date().toISOString()
      },
      severity: 'info'
    });
  }

  static async logImportData(importType, user, stats) {
    return this.log({
      action: 'IMPORT_DATA',
      description: `Import de données: ${importType} (${stats.created || 0} créés, ${stats.updated || 0} mis à jour)`,
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      metadata: {
        importType,
        stats,
        timestamp: new Date().toISOString()
      },
      severity: 'info'
    });
  }

  static async logSystemError(error, context = {}) {
    return this.log({
      action: 'SYSTEM_ERROR',
      description: `Erreur système: ${error.message}`,
      metadata: {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack
        },
        context
      },
      severity: 'error'
    });
  }

  static async logSecurityAlert(message, user = null, metadata = {}) {
    return this.log({
      action: 'SECURITY_ALERT',
      description: `Alerte sécurité: ${message}`,
      userId: user?.id,
      userEmail: user?.email,
      userRole: user?.role,
      metadata,
      severity: 'critical'
    });
  }

  // Récupérer les activités récentes
  static async getRecentActivities(limit = 50, filters = {}) {
    try {
      const where = {};
      
      if (filters.userId) {
        where.userId = filters.userId;
      }
      
      if (filters.action) {
        where.action = filters.action;
      }
      
      if (filters.severity) {
        where.severity = filters.severity;
      }

      if (filters.dateFrom) {
        where.createdAt = {
          ...where.createdAt,
          [sequelize.Sequelize.Op.gte]: filters.dateFrom
        };
      }

      if (filters.dateTo) {
        where.createdAt = {
          ...where.createdAt,
          [sequelize.Sequelize.Op.lte]: filters.dateTo
        };
      }

      const activities = await ActivityLog.findAll({
        where,
        include: [
          {
            model: require('../models').User,
            as: 'user',
            attributes: ['id', 'email', 'firstName', 'lastName', 'role']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit
      });

      return activities;
    } catch (error) {
      console.error('❌ Erreur récupération activités:', error);
      return [];
    }
  }

  // Statistiques des activités
  static async getActivityStats(period = '24h') {
    try {
      const dateFrom = new Date();
      
      switch (period) {
        case '1h':
          dateFrom.setHours(dateFrom.getHours() - 1);
          break;
        case '24h':
          dateFrom.setDate(dateFrom.getDate() - 1);
          break;
        case '7d':
          dateFrom.setDate(dateFrom.getDate() - 7);
          break;
        case '30d':
          dateFrom.setDate(dateFrom.getDate() - 30);
          break;
        default:
          dateFrom.setDate(dateFrom.getDate() - 1);
      }

      const stats = await ActivityLog.findAll({
        where: {
          createdAt: {
            [sequelize.Sequelize.Op.gte]: dateFrom
          }
        },
        attributes: [
          'action',
          'severity',
          [sequelize.Sequelize.fn('COUNT', sequelize.Sequelize.col('id')), 'count']
        ],
        group: ['action', 'severity'],
        order: [[sequelize.Sequelize.literal('count'), 'DESC']]
      });

      return stats;
    } catch (error) {
      console.error('❌ Erreur statistiques activités:', error);
      return [];
    }
  }
}

module.exports = ActivityService;
