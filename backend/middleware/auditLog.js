const AuditLog = require('../models/AuditLog');
const User = require('../models/User');

/**
 * 操作日志中间件
 * @param {Object} options - 配置选项
 * @param {String} options.module - 模块名称
 * @param {String} options.entityType - 实体类型
 * @param {Function} options.getEntityName - 获取实体名称的函数
 * @param {Function} options.getChanges - 获取变更内容的函数
 */
const auditLog = (options = {}) => {
  return async (req, res, next) => {
    const originalSend = res.json;
    
    res.json = async function(data) {
      try {
        // 获取用户信息
        let user = null;
        if (req.user && req.user.userId) {
          user = await User.findById(req.user.userId);
        }

        // 确定操作类型
        let action = 'OTHER';
        if (req.method === 'POST') {
          action = 'CREATE';
        } else if (req.method === 'PUT' || req.method === 'PATCH') {
          action = 'UPDATE';
        } else if (req.method === 'DELETE') {
          action = 'DELETE';
        } else if (req.method === 'GET') {
          // GET请求通常不记录，除非是导出等特殊操作
          if (req.path.includes('/export')) {
            action = 'EXPORT';
          } else if (req.path.includes('/import')) {
            action = 'IMPORT';
          } else {
            // 默认不记录GET请求
            return originalSend.call(this, data);
          }
        }

        // 获取实体信息
        const entityId = req.params.id || req.body._id || req.body.id;
        let entityName = options.entityName || '';
        
        if (options.getEntityName && typeof options.getEntityName === 'function') {
          try {
            entityName = await options.getEntityName(req, data);
          } catch (e) {
            // 忽略错误
          }
        }

        // 获取变更内容
        let changes = null;
        if (options.getChanges && typeof options.getChanges === 'function') {
          try {
            changes = await options.getChanges(req, data);
          } catch (e) {
            // 忽略错误
          }
        } else if (action === 'UPDATE' && req.body) {
          // 默认记录更新字段
          const changeMap = new Map();
          Object.keys(req.body).forEach(key => {
            if (key !== '_id' && key !== '__v' && key !== 'createdAt' && key !== 'updatedAt') {
              changeMap.set(key, req.body[key]);
            }
          });
          if (changeMap.size > 0) {
            changes = Object.fromEntries(changeMap);
          }
        }

        // 构建描述
        let description = options.description || '';
        if (!description) {
          const actionMap = {
            'CREATE': '创建',
            'UPDATE': '更新',
            'DELETE': '删除',
            'VIEW': '查看',
            'EXPORT': '导出',
            'IMPORT': '导入'
          };
          description = `${actionMap[action] || '操作'}${options.entityType || '记录'}`;
          if (entityName) {
            description += `: ${entityName}`;
          }
        }

        // 记录日志
        if (user || req.user) {
          const logData = {
            action,
            module: options.module || 'SYSTEM',
            entityType: options.entityType || 'UNKNOWN',
            entityId: entityId ? String(entityId) : undefined,
            entityName,
            description,
            userId: user ? user._id : req.user.userId,
            username: user ? (user.name || user.username) : req.user.username,
            userEmail: user ? user.email : undefined,
            ipAddress: req.ip || req.connection.remoteAddress,
            userAgent: req.get('user-agent'),
            status: res.statusCode >= 200 && res.statusCode < 300 ? 'SUCCESS' : 'FAILURE',
            errorMessage: data.message && res.statusCode >= 400 ? data.message : undefined
          };

          if (changes) {
            logData.changes = changes;
          }

          // 异步记录，不阻塞响应
          AuditLog.create(logData).catch(err => {
            console.error('记录操作日志失败:', err);
          });
        }
      } catch (error) {
        console.error('操作日志中间件错误:', error);
      }

      return originalSend.call(this, data);
    };

    next();
  };
};

/**
 * 手动记录操作日志
 */
const logAction = async (options) => {
  try {
    const {
      action,
      module,
      entityType,
      entityId,
      entityName,
      description,
      userId,
      username,
      userEmail,
      ipAddress,
      userAgent,
      status = 'SUCCESS',
      errorMessage,
      changes
    } = options;

    if (!userId) {
      return;
    }

    const logData = {
      action,
      module: module || 'SYSTEM',
      entityType: entityType || 'UNKNOWN',
      entityId: entityId ? String(entityId) : undefined,
      entityName,
      description,
      userId,
      username,
      userEmail,
      ipAddress,
      userAgent,
      status,
      errorMessage
    };

    if (changes) {
      logData.changes = changes;
    }

    await AuditLog.create(logData);
  } catch (error) {
    console.error('记录操作日志失败:', error);
  }
};

module.exports = { auditLog, logAction };

