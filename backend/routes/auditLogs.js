const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');
const auth = require('../middleware/auth');

// 获取所有操作日志
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      module = '', 
      action = '', 
      userId = '',
      startDate = '', 
      endDate = '',
      search = '',
      status = ''
    } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    
    if (module) query.module = module;
    if (action) query.action = action;
    if (userId) query.userId = userId;
    if (status) query.status = status;
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { entityName: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { userEmail: { $regex: search, $options: 'i' } }
      ];
    }

    const logs = await AuditLog.find(query)
      .populate('userId', 'name username email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await AuditLog.countDocuments(query);

    res.json({
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取操作日志失败', error: error.message });
  }
});

// 获取单个操作日志详情
router.get('/:id', auth, async (req, res) => {
  try {
    const log = await AuditLog.findById(req.params.id)
      .populate('userId', 'name username email role');
    if (!log) {
      return res.status(404).json({ message: '操作日志不存在' });
    }
    res.json({ log });
  } catch (error) {
    res.status(500).json({ message: '获取操作日志失败', error: error.message });
  }
});

// 获取操作统计
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const matchQuery = {};
    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) matchQuery.createdAt.$lte = new Date(endDate);
    }

    const stats = await AuditLog.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            module: '$module',
            action: '$action'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: '$_id.module',
          actions: {
            $push: {
              action: '$_id.action',
              count: '$count'
            }
          },
          total: { $sum: '$count' }
        }
      }
    ]);

    // 按用户统计
    const userStats = await AuditLog.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$userId',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          userId: '$_id',
          username: '$user.username',
          name: '$user.name',
          count: 1
        }
      }
    ]);

    res.json({
      moduleStats: stats,
      topUsers: userStats
    });
  } catch (error) {
    res.status(500).json({ message: '获取操作统计失败', error: error.message });
  }
});

// 导出操作日志
router.get('/export/excel', auth, async (req, res) => {
  try {
    const { startDate, endDate, module, action, userId } = req.query;
    
    const query = {};
    if (module) query.module = module;
    if (action) query.action = action;
    if (userId) query.userId = userId;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const logs = await AuditLog.find(query)
      .populate('userId', 'name username email')
      .sort({ createdAt: -1 })
      .limit(10000); // 限制导出数量

    const { exportToExcel } = require('../utils/importExport');
    const headers = [
      { key: 'createdAt', label: '时间' },
      { key: 'module', label: '模块' },
      { key: 'action', label: '操作' },
      { key: 'entityType', label: '实体类型' },
      { key: 'entityName', label: '实体名称' },
      { key: 'description', label: '描述' },
      { key: 'username', label: '操作人' },
      { key: 'ipAddress', label: 'IP地址' },
      { key: 'status', label: '状态' }
    ];

    const exportData = logs.map(log => ({
      createdAt: new Date(log.createdAt).toLocaleString('zh-CN'),
      module: log.module,
      action: log.action,
      entityType: log.entityType,
      entityName: log.entityName || '',
      description: log.description,
      username: log.username || (log.userId?.name || log.userId?.username || ''),
      ipAddress: log.ipAddress || '',
      status: log.status
    }));

    const excelBuffer = exportToExcel(exportData, headers, '操作日志');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=操作日志_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出操作日志失败', error: error.message });
  }
});

// 删除旧日志（仅管理员）
router.delete('/cleanup', auth, async (req, res) => {
  try {
    // 检查用户权限
    const user = await User.findById(req.user.userId);
    if (user.role !== 'admin') {
      return res.status(403).json({ message: '无权限执行此操作' });
    }

    const { days = 90 } = req.query; // 默认保留90天
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const result = await AuditLog.deleteMany({
      createdAt: { $lt: cutoffDate }
    });

    res.json({ 
      message: '清理完成', 
      deletedCount: result.deletedCount 
    });
  } catch (error) {
    res.status(500).json({ message: '清理操作日志失败', error: error.message });
  }
});

module.exports = router;

