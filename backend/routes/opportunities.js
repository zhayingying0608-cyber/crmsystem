const express = require('express');
const router = express.Router();
const multer = require('multer');
const Opportunity = require('../models/Opportunity');
const Customer = require('../models/Customer');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { exportToExcel, importFromExcel, validateRequiredFields } = require('../utils/importExport');

// 配置multer用于文件上传
const upload = multer({ storage: multer.memoryStorage() });

// 生成销售机会编号
const generateOpportunityNumber = async () => {
  const count = await Opportunity.countDocuments();
  return `OPP${String(count + 1).padStart(6, '0')}`;
};

// 获取所有销售机会（支持分页和搜索）
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', stage = '', assignedTo = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { opportunityNumber: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } }
      ];
    }
    if (stage) query.stage = stage;
    if (assignedTo) query.assignedTo = assignedTo;

    const opportunities = await Opportunity.find(query)
      .populate('customerId', 'name company')
      .populate('assignedTo', 'name username')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Opportunity.countDocuments(query);

    res.json({
      opportunities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取销售机会列表失败', error: error.message });
  }
});

// 获取销售机会统计
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const total = await Opportunity.countDocuments();
    const byStage = await Opportunity.aggregate([
      { $group: { _id: '$stage', count: { $sum: 1 } } }
    ]);
    const totalExpected = await Opportunity.aggregate([
      { $group: { _id: null, total: { $sum: '$expectedAmount' } } }
    ]);
    const weightedValue = await Opportunity.aggregate([
      {
        $project: {
          weighted: { $multiply: ['$expectedAmount', { $divide: ['$probability', 100] }] }
        }
      },
      { $group: { _id: null, total: { $sum: '$weighted' } } }
    ]);

    res.json({
      total,
      byStage: byStage.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      totalExpectedAmount: totalExpected[0]?.total || 0,
      weightedValue: weightedValue[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
});

// 导出销售机会数据
router.get('/export', auth, async (req, res) => {
  try {
    const opportunities = await Opportunity.find()
      .populate('customerId', 'name company')
      .populate('assignedTo', 'name username')
      .sort({ createdAt: -1 });

    const headers = [
      { key: 'opportunityNumber', label: '机会编号' },
      { key: 'customerName', label: '客户姓名' },
      { key: 'title', label: '标题' },
      { key: 'description', label: '描述' },
      { key: 'expectedAmount', label: '预期金额' },
      { key: 'probability', label: '成交概率(%)' },
      { key: 'stage', label: '阶段' },
      { key: 'expectedCloseDate', label: '预期成交日期' },
      { key: 'source', label: '来源' },
      { key: 'assignedToName', label: '负责人' },
      { key: 'competitors', label: '竞争对手' },
      { key: 'nextStep', label: '下一步' },
      { key: 'nextStepDate', label: '下一步日期' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' },
      { key: 'createdAt', label: '创建时间' }
    ];

    const excelBuffer = exportToExcel(opportunities, headers, '销售机会数据');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=销售机会数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 下载销售机会导入模板
router.get('/import/template', auth, async (req, res) => {
  try {
    const headers = [
      { key: 'opportunityNumber', label: '机会编号' },
      { key: 'customerEmail', label: '客户邮箱' },
      { key: 'title', label: '标题' },
      { key: 'description', label: '描述' },
      { key: 'expectedAmount', label: '预期金额' },
      { key: 'probability', label: '成交概率(%)' },
      { key: 'stage', label: '阶段' },
      { key: 'expectedCloseDate', label: '预期成交日期' },
      { key: 'source', label: '来源' },
      { key: 'assignedToUsername', label: '负责人用户名' },
      { key: 'competitors', label: '竞争对手' },
      { key: 'nextStep', label: '下一步' },
      { key: 'nextStepDate', label: '下一步日期' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' }
    ];

    const excelBuffer = exportToExcel([], headers, '销售机会导入模板');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=销售机会导入模板.xlsx');
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导入模板生成失败', error: error.message });
  }
});

// 获取单个销售机会详情
router.get('/:id', auth, async (req, res) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id)
      .populate('customerId', 'name company email phone')
      .populate('assignedTo', 'name username');
    if (!opportunity) {
      return res.status(404).json({ message: '销售机会不存在' });
    }
    res.json(opportunity);
  } catch (error) {
    res.status(500).json({ message: '获取销售机会详情失败', error: error.message });
  }
});

// 创建销售机会
router.post('/', auth, async (req, res) => {
  try {
    const opportunityNumber = await generateOpportunityNumber();
    const customer = await Customer.findById(req.body.customerId);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    let assignedToName = '';
    if (req.body.assignedTo) {
      const user = await User.findById(req.body.assignedTo);
      assignedToName = user ? user.name || user.username : '';
    }

    const opportunity = new Opportunity({
      ...req.body,
      opportunityNumber,
      customerName: customer.name,
      assignedToName
    });
    await opportunity.save();
    res.status(201).json(opportunity);
  } catch (error) {
    res.status(400).json({ message: '创建销售机会失败', error: error.message });
  }
});

// 导入销售机会数据
router.post('/import', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传文件' });
    }

    const headers = [
      { key: 'opportunityNumber', label: '机会编号' },
      { key: 'customerEmail', label: '客户邮箱' },
      { key: 'title', label: '标题' },
      { key: 'description', label: '描述' },
      { key: 'expectedAmount', label: '预期金额' },
      { key: 'probability', label: '成交概率(%)' },
      { key: 'stage', label: '阶段' },
      { key: 'expectedCloseDate', label: '预期成交日期' },
      { key: 'source', label: '来源' },
      { key: 'assignedToUsername', label: '负责人用户名' },
      { key: 'competitors', label: '竞争对手' },
      { key: 'nextStep', label: '下一步' },
      { key: 'nextStepDate', label: '下一步日期' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' }
    ];

    const importedData = importFromExcel(req.file.buffer, headers, {
      skipFirstRow: true,
      validate: (item, rowIndex) => {
        return validateRequiredFields(item, ['opportunityNumber', 'customerEmail', 'title', 'expectedAmount']);
      }
    });

    const results = {
      success: [],
      failed: [],
      total: importedData.length
    };

    for (const item of importedData) {
      try {
        // 查找客户
        const customer = await Customer.findOne({ email: item.customerEmail });
        if (!customer) {
          results.failed.push({
            opportunityNumber: item.opportunityNumber || '未知',
            error: '客户不存在'
          });
          continue;
        }

        // 检查机会编号是否已存在
        const existing = await Opportunity.findOne({ opportunityNumber: item.opportunityNumber });
        if (existing) {
          results.failed.push({
            opportunityNumber: item.opportunityNumber,
            error: '机会编号已存在'
          });
          continue;
        }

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

        // 处理标签和竞争对手
        const tags = item.tags && typeof item.tags === 'string'
          ? item.tags.split(',').map(t => t.trim()).filter(t => t)
          : [];
        const competitors = item.competitors && typeof item.competitors === 'string'
          ? item.competitors.split(',').map(c => c.trim()).filter(c => c)
          : [];

        const opportunityData = {
          opportunityNumber: item.opportunityNumber,
          customerId: customer._id,
          customerName: customer.name,
          title: item.title,
          description: item.description,
          expectedAmount: parseFloat(item.expectedAmount) || 0,
          probability: parseInt(item.probability) || 50,
          stage: item.stage || '初步接触',
          expectedCloseDate: item.expectedCloseDate ? new Date(item.expectedCloseDate) : undefined,
          source: item.source || '其他',
          assignedTo,
          assignedToName,
          competitors,
          nextStep: item.nextStep,
          nextStepDate: item.nextStepDate ? new Date(item.nextStepDate) : undefined,
          tags,
          notes: item.notes
        };

        const opportunity = new Opportunity(opportunityData);
        await opportunity.save();
        results.success.push(opportunity);
      } catch (error) {
        results.failed.push({
          opportunityNumber: item.opportunityNumber || '未知',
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

// 批量更新销售机会阶段
router.put('/batch/update-stage', auth, async (req, res) => {
  try {
    const { ids, stage } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请提供有效的ID列表' });
    }
    if (!stage) {
      return res.status(400).json({ message: '请提供目标阶段' });
    }
    await Opportunity.updateMany(
      { _id: { $in: ids } },
      { $set: { stage } }
    );
    res.json({ message: '批量更新成功' });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
});

// 更新销售机会
router.put('/:id', auth, async (req, res) => {
  try {
    if (req.body.assignedTo) {
      const user = await User.findById(req.body.assignedTo);
      req.body.assignedToName = user ? user.name || user.username : '';
    }

    const opportunity = await Opportunity.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!opportunity) {
      return res.status(404).json({ message: '销售机会不存在' });
    }
    res.json(opportunity);
  } catch (error) {
    res.status(400).json({ message: '更新销售机会失败', error: error.message });
  }
});

// 批量删除销售机会
router.delete('/batch/delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请提供有效的ID列表' });
    }
    await Opportunity.deleteMany({ _id: { $in: ids } });
    res.json({ message: '批量删除成功' });
  } catch (error) {
    res.status(500).json({ message: '批量删除失败', error: error.message });
  }
});

// 删除销售机会
router.delete('/:id', auth, async (req, res) => {
  try {
    const opportunity = await Opportunity.findByIdAndDelete(req.params.id);
    if (!opportunity) {
      return res.status(404).json({ message: '销售机会不存在' });
    }
    res.json({ message: '销售机会删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除销售机会失败', error: error.message });
  }
});

module.exports = router;
