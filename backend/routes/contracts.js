const express = require('express');
const router = express.Router();
const multer = require('multer');
const Contract = require('../models/Contract');
const Customer = require('../models/Customer');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');
const { exportToExcel, importFromExcel, validateRequiredFields } = require('../utils/importExport');

// 配置multer用于文件上传
const upload = multer({ storage: multer.memoryStorage() });

// 生成合同编号
const generateContractNumber = async () => {
  const count = await Contract.countDocuments();
  return `CT${String(count + 1).padStart(6, '0')}`;
};

// 获取所有合同（支持分页和搜索）
router.get('/', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '', type = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { contractNumber: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) query.status = status;
    if (type) query.type = type;

    const contracts = await Contract.find(query)
      .populate('customerId', 'name company')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Contract.countDocuments(query);

    res.json({
      contracts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取合同列表失败', error: error.message });
  }
});

// 获取合同统计
router.get('/stats/summary', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const total = await Contract.countDocuments();
    const byStatus = await Contract.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    const totalAmount = await Contract.aggregate([
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      total,
      byStatus: byStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      totalAmount: totalAmount[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
});

// 导出合同数据
router.get('/export', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const contracts = await Contract.find()
      .populate('customerId', 'name company')
      .sort({ createdAt: -1 });

    const headers = [
      { key: 'contractNumber', label: '合同编号' },
      { key: 'customerName', label: '客户姓名' },
      { key: 'title', label: '合同标题' },
      { key: 'type', label: '合同类型' },
      { key: 'amount', label: '合同金额' },
      { key: 'startDate', label: '开始日期' },
      { key: 'endDate', label: '结束日期' },
      { key: 'status', label: '状态' },
      { key: 'paymentTerms', label: '付款条件' },
      { key: 'signedDate', label: '签署日期' },
      { key: 'signedBy', label: '签署人' },
      { key: 'notes', label: '备注' },
      { key: 'createdAt', label: '创建时间' }
    ];

    const excelBuffer = exportToExcel(contracts, headers, '合同数据');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=合同数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 下载合同导入模板
router.get('/import/template', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const headers = [
      { key: 'contractNumber', label: '合同编号' },
      { key: 'customerEmail', label: '客户邮箱' },
      { key: 'title', label: '合同标题' },
      { key: 'type', label: '合同类型' },
      { key: 'amount', label: '合同金额' },
      { key: 'startDate', label: '开始日期' },
      { key: 'endDate', label: '结束日期' },
      { key: 'status', label: '状态' },
      { key: 'paymentTerms', label: '付款条件' },
      { key: 'signedDate', label: '签署日期' },
      { key: 'signedBy', label: '签署人' },
      { key: 'notes', label: '备注' }
    ];

    const excelBuffer = exportToExcel([], headers, '合同导入模板');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=合同导入模板.xlsx');
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导入模板生成失败', error: error.message });
  }
});

// 批量更新合同状态
router.put('/batch/update-status', auth, async (req, res) => {
  try {
    const { ids, status } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请提供有效的ID列表' });
    }
    if (!status) {
      return res.status(400).json({ message: '请提供目标状态' });
    }
    await Contract.updateMany(
      { _id: { $in: ids } },
      { $set: { status } }
    );
    res.json({ message: '批量更新成功' });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
});

// 批量删除合同
router.delete('/batch/delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请提供有效的ID列表' });
    }
    await Contract.deleteMany({ _id: { $in: ids } });
    res.json({ message: '批量删除成功' });
  } catch (error) {
    res.status(500).json({ message: '批量删除失败', error: error.message });
  }
});

// 获取单个合同详情
router.get('/:id', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const contract = await Contract.findById(req.params.id).populate('customerId', 'name company email phone');
    if (!contract) {
      return res.status(404).json({ message: '合同不存在' });
    }
    res.json(contract);
  } catch (error) {
    res.status(500).json({ message: '获取合同详情失败', error: error.message });
  }
});

// 创建合同
router.post('/', auth, async (req, res) => {
  try {
    const contractNumber = await generateContractNumber();
    const customer = await Customer.findById(req.body.customerId);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    const contract = new Contract({
      ...req.body,
      contractNumber,
      customerName: customer.name
    });
    await contract.save();
    res.status(201).json(contract);
  } catch (error) {
    res.status(400).json({ message: '创建合同失败', error: error.message });
  }
});

// 导入合同数据
router.post('/import', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传文件' });
    }
    
    const headers = [
      { key: 'contractNumber', label: '合同编号' },
      { key: 'customerEmail', label: '客户邮箱' },
      { key: 'title', label: '合同标题' },
      { key: 'type', label: '合同类型' },
      { key: 'amount', label: '合同金额' },
      { key: 'startDate', label: '开始日期' },
      { key: 'endDate', label: '结束日期' },
      { key: 'status', label: '状态' },
      { key: 'paymentTerms', label: '付款条件' },
      { key: 'signedDate', label: '签署日期' },
      { key: 'signedBy', label: '签署人' },
      { key: 'notes', label: '备注' }
    ];
    
    const importedData = importFromExcel(req.file.buffer, headers, {
      skipFirstRow: true,
      validate: (item, rowIndex) => {
        return validateRequiredFields(item, ['contractNumber', 'customerEmail', 'title', 'amount', 'startDate', 'endDate']);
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
            contractNumber: item.contractNumber || '未知',
            error: '客户不存在'
          });
          continue;
        }
        
        // 检查合同编号是否已存在
        const existing = await Contract.findOne({ contractNumber: item.contractNumber });
        if (existing) {
          results.failed.push({
            contractNumber: item.contractNumber,
            error: '合同编号已存在'
          });
          continue;
        }
        
        // 转换数据类型
        const contractData = {
          contractNumber: item.contractNumber,
          customerId: customer._id,
          customerName: customer.name,
          title: item.title,
          type: item.type || '销售合同',
          amount: parseFloat(item.amount) || 0,
          startDate: new Date(item.startDate),
          endDate: new Date(item.endDate),
          status: item.status || '草稿',
          paymentTerms: item.paymentTerms,
          signedDate: item.signedDate ? new Date(item.signedDate) : undefined,
          signedBy: item.signedBy,
          notes: item.notes
        };
        
        const contract = new Contract(contractData);
        await contract.save();
        results.success.push(contract);
      } catch (error) {
        results.failed.push({
          contractNumber: item.contractNumber || '未知',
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

// 更新合同
router.put('/:id', auth, async (req, res) => {
  try {
    const contract = await Contract.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!contract) {
      return res.status(404).json({ message: '合同不存在' });
    }
    res.json(contract);
  } catch (error) {
    res.status(400).json({ message: '更新合同失败', error: error.message });
  }
});

// 删除合同
router.delete('/:id', auth, async (req, res) => {
  try {
    const contract = await Contract.findByIdAndDelete(req.params.id);
    if (!contract) {
      return res.status(404).json({ message: '合同不存在' });
    }
    res.json({ message: '合同删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除合同失败', error: error.message });
  }
});

module.exports = router;
