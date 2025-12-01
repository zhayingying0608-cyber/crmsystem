const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: ['CREATE', 'UPDATE', 'DELETE', 'VIEW', 'EXPORT', 'IMPORT', 'LOGIN', 'LOGOUT', 'OTHER']
  },
  module: {
    type: String,
    required: true,
    enum: ['CUSTOMER', 'ORDER', 'PRODUCT', 'CONTRACT', 'OPPORTUNITY', 'TASK', 'INVENTORY', 'USER', 'AUTH', 'SYSTEM']
  },
  entityType: {
    type: String,
    required: true
  },
  entityId: {
    type: String
  },
  entityName: String,
  description: {
    type: String,
    required: true
  },
  changes: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: String,
  userEmail: String,
  ipAddress: String,
  userAgent: String,
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILURE'],
    default: 'SUCCESS'
  },
  errorMessage: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 索引
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ module: 1, action: 1, createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);

