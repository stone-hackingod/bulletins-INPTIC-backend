const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ActivityLog = sequelize.define('ActivityLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    action: {
      type: DataTypes.ENUM(
        'LOGIN',
        'LOGOUT',
        'CREATE_STUDENT',
        'UPDATE_STUDENT',
        'DELETE_STUDENT',
        'CREATE_GRADE',
        'UPDATE_GRADE',
        'DELETE_GRADE',
        'CREATE_USER',
        'UPDATE_USER',
        'DELETE_USER',
        'CREATE_GROUP',
        'UPDATE_GROUP',
        'DELETE_GROUP',
        'CREATE_SUBJECT',
        'UPDATE_SUBJECT',
        'DELETE_SUBJECT',
        'EXPORT_DATA',
        'IMPORT_DATA',
        'SYSTEM_ERROR',
        'SECURITY_ALERT'
      ),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    userEmail: {
      type: DataTypes.STRING,
      allowNull: true
    },
    userRole: {
      type: DataTypes.ENUM('admin', 'secretariat', 'teacher', 'student'),
      allowNull: true
    },
    targetId: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    targetType: {
      type: DataTypes.ENUM('student', 'grade', 'user', 'group', 'subject', 'ue'),
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    severity: {
      type: DataTypes.ENUM('info', 'warning', 'error', 'critical'),
      allowNull: false,
      defaultValue: 'info'
    }
  }, {
    tableName: 'ActivityLogs',
    timestamps: true,
    indexes: [
      {
        fields: ['createdAt']
      },
      {
        fields: ['userId']
      },
      {
        fields: ['action']
      },
      {
        fields: ['severity']
      }
    ]
  });

  ActivityLog.associate = (models) => {
    ActivityLog.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
  };

  return ActivityLog;
};
