const express = require('express');
const router = express.Router();
const multer = require('multer');
const Task = require('../models/Task');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { exportToExcel, importFromExcel, validateRequiredFields } = require('../utils/importExport');

// 配置multer用于文件上传
const upload = multer({ storage: multer.memoryStorage() });

// 获取所有任务（支持分页和搜索）
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '', priority = '', assignedTo = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignedTo) query.assignedTo = assignedTo;

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name username')
      .populate('completedBy', 'name username')
      .sort({ dueDate: 1, priority: -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Task.countDocuments(query);

    res.json({
      tasks,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取任务列表失败', error: error.message });
  }
});

// 获取单个任务详情
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name username')
      .populate('completedBy', 'name username');
    if (!task) {
      return res.status(404).json({ message: '任务不存在' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ message: '获取任务详情失败', error: error.message });
  }
});

// 创建任务
router.post('/', auth, async (req, res) => {
  try {
    let assignedToName = '';
    if (req.body.assignedTo) {
      const user = await User.findById(req.body.assignedTo);
      assignedToName = user ? user.name || user.username : '';
    }

    const task = new Task({
      ...req.body,
      assignedToName
    });
    await task.save();
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ message: '创建任务失败', error: error.message });
  }
});

// 更新任务
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.body.assignedTo) {
      const user = await User.findById(req.body.assignedTo);
      req.body.assignedToName = user ? user.name || user.username : '';
    }

    if (req.body.status === '已完成' && !req.body.completedAt) {
      req.body.completedAt = new Date();
      req.body.completedBy = req.user.userId;
    }

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!task) {
      return res.status(404).json({ message: '任务不存在' });
    }
    res.json(task);
  } catch (error) {
    res.status(400).json({ message: '更新任务失败', error: error.message });
  }
});

// 删除任务
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return res.status(404).json({ message: '任务不存在' });
    }
    res.json({ message: '任务删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除任务失败', error: error.message });
  }
});

// 批量更新任务状态
router.put('/batch/update-status', auth, async (req, res) => {
  try {
    const { ids, status } = req.body;
    const updateData = { status };
    if (status === '已完成') {
      updateData.completedAt = new Date();
      updateData.completedBy = req.user.userId;
    }
    await Task.updateMany(
      { _id: { $in: ids } },
      { $set: updateData }
    );
    res.json({ message: '批量更新成功' });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
});

// 批量删除任务
router.delete('/batch/delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    await Task.deleteMany({ _id: { $in: ids } });
    res.json({ message: '批量删除成功' });
  } catch (error) {
    res.status(500).json({ message: '批量删除失败', error: error.message });
  }
});

// 获取我的任务
router.get('/my/tasks', auth, async (req, res) => {
  try {
    const tasks = await Task.find({ assignedTo: req.user.userId })
      .sort({ dueDate: 1, priority: -1 })
      .limit(50);
    res.json({ tasks });
  } catch (error) {
    res.status(500).json({ message: '获取我的任务失败', error: error.message });
  }
});

// 获取任务统计
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const total = await Task.countDocuments();
    const byStatus = await Task.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const byPriority = await Task.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    const overdue = await Task.countDocuments({
      status: { $ne: '已完成' },
      dueDate: { $lt: new Date() }
    });

    res.json({
      total,
      byStatus: byStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byPriority: byPriority.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      overdue
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
});

// 导出任务数据
router.get('/export', auth, async (req, res) => {
  try {
    const tasks = await Task.find()
      .populate('assignedTo', 'name username')
      .populate('completedBy', 'name username')
      .sort({ createdAt: -1 });
    
    const headers = [
      { key: 'title', label: '标题' },
      { key: 'description', label: '描述' },
      { key: 'type', label: '类型' },
      { key: 'priority', label: '优先级' },
      { key: 'status', label: '状态' },
      { key: 'dueDate', label: '截止日期' },
      { key: 'assignedToName', label: '负责人' },
      { key: 'relatedTo.type', label: '关联类型' },
      { key: 'relatedTo.name', label: '关联对象' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' },
      { key: 'completedAt', label: '完成时间' },
      { key: 'createdAt', label: '创建时间' }
    ];
    
    const excelBuffer = exportToExcel(tasks, headers, '任务数据');
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=任务数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 下载任务导入模板
router.get('/import/template', auth, async (req, res) => {
  try {
    const headers = [
      { key: 'title', label: '标题' },
      { key: 'description', label: '描述' },
      { key: 'type', label: '类型' },
      { key: 'priority', label: '优先级' },
      { key: 'status', label: '状态' },
      { key: 'dueDate', label: '截止日期' },
      { key: 'assignedToUsername', label: '负责人用户名' },
      { key: 'relatedToType', label: '关联类型' },
      { key: 'relatedToName', label: '关联对象' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' }
    ];

    const excelBuffer = exportToExcel([], headers, '任务导入模板');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=任务导入模板.xlsx');
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导入模板生成失败', error: error.message });
  }
});

// 导入任务数据
router.post('/import', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传文件' });
    }
    
    const headers = [
      { key: 'title', label: '标题' },
      { key: 'description', label: '描述' },
      { key: 'type', label: '类型' },
      { key: 'priority', label: '优先级' },
      { key: 'status', label: '状态' },
      { key: 'dueDate', label: '截止日期' },
      { key: 'assignedToUsername', label: '负责人用户名' },
      { key: 'relatedToType', label: '关联类型' },
      { key: 'relatedToName', label: '关联对象' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' }
    ];
    
    const importedData = importFromExcel(req.file.buffer, headers, {
      skipFirstRow: true,
      validate: (item, rowIndex) => {
        return validateRequiredFields(item, ['title']);
      }
    });
    
    const results = {
      success: [],
      failed: [],
      total: importedData.length
    };
    
    for (const item of importedData) {
      try {
        // 查找负责人
        let assignedTo = null;
        let assignedToName = '';
        if (item.assignedToUsername) {
          const user = await User.findOne({ username: item.assignedToUsername });
          if (user) {
            assignedTo = user._id;
            assignedToName = user.name || user.username;
          }
        }
        
        // 处理标签
        const tags = item.tags && typeof item.tags === 'string' 
          ? item.tags.split(',').map(t => t.trim()).filter(t => t) 
          : [];
        
        // 处理关联对象
        const relatedTo = item.relatedToType && item.relatedToName
          ? {
              type: item.relatedToType,
              name: item.relatedToName
            }
          : undefined;
        
        const taskData = {
          title: item.title,
          description: item.description,
          type: item.type || '其他',
          priority: item.priority || '中',
          status: item.status || '待处理',
          dueDate: item.dueDate ? new Date(item.dueDate) : undefined,
          assignedTo,
          assignedToName,
          relatedTo,
          tags,
          notes: item.notes
        };
        
        const task = new Task(taskData);
        await task.save();
        results.success.push(task);
      } catch (error) {
        results.failed.push({
          title: item.title || '未知',
          error: error.message
        });
      }
    }
    
    res.json({
      message: `导入完成：成功 ${results.success.length} 条，失败 ${results.failed.length} 条`,
      results
    });
  } catch (error) {
    res.status(500).json({ message: '导入失败', error: error.message });
  }
});

module.exports = router;

