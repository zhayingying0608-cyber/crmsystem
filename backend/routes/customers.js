const express = require('express');
const router = express.Router();
const multer = require('multer');
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');
const { exportToExcel, importFromExcel, validateRequiredFields } = require('../utils/importExport');

// 配置multer用于文件上传
const upload = multer({ storage: multer.memoryStorage() });

// 获取所有客户（支持分页和搜索）
router.get('/', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', customerType = '', customerValue = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (customerType) query.customerType = customerType;
    if (customerValue) query.customerValue = customerValue;

    const customers = await Customer.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Customer.countDocuments(query);

    res.json({
      customers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取客户列表失败', error: error.message });
  }
});

// 获取客户统计
router.get('/stats/overview', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const totalCustomers = await Customer.countDocuments();
    const customersByType = await Customer.aggregate([
      { $group: { _id: '$customerType', count: { $sum: 1 } } }
    ]);
    const customersByValue = await Customer.aggregate([
      { $group: { _id: '$customerValue', count: { $sum: 1 } } }
    ]);
    const customersByIndustry = await Customer.aggregate([
      { $group: { _id: '$industry', count: { $sum: 1 } } }
    ]);

    res.json({
      totalCustomers,
      byType: customersByType,
      byValue: customersByValue,
      byIndustry: customersByIndustry
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
});

// 导出客户数据
router.get('/export', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });

    const headers = [
      { key: 'name', label: '姓名' },
      { key: 'company', label: '公司' },
      { key: 'email', label: '邮箱' },
      { key: 'phone', label: '电话' },
      { key: 'industry', label: '行业' },
      { key: 'address.province', label: '省份' },
      { key: 'address.city', label: '城市' },
      { key: 'address.district', label: '区县' },
      { key: 'address.detail', label: '详细地址' },
      { key: 'customerType', label: '客户类型' },
      { key: 'customerValue', label: '客户价值' },
      { key: 'totalOrders', label: '订单总数' },
      { key: 'totalAmount', label: '总金额' },
      { key: 'lastOrderDate', label: '最后订单日期' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' },
      { key: 'createdAt', label: '创建时间' }
    ];

    const excelBuffer = exportToExcel(customers, headers, '客户数据');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=客户数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 下载客户导入模板
router.get('/import/template', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const headers = [
      { key: 'name', label: '姓名' },
      { key: 'company', label: '公司' },
      { key: 'email', label: '邮箱' },
      { key: 'phone', label: '电话' },
      { key: 'industry', label: '行业' },
      { key: 'address.province', label: '省份' },
      { key: 'address.city', label: '城市' },
      { key: 'address.district', label: '区县' },
      { key: 'address.detail', label: '详细地址' },
      { key: 'customerType', label: '客户类型' },
      { key: 'customerValue', label: '客户价值' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' }
    ];

    // 只生成一行空数据，用户根据表头填写
    const excelBuffer = exportToExcel([], headers, '客户导入模板');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=客户导入模板.xlsx');
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导入模板生成失败', error: error.message });
  }
});

// 获取单个客户详情
router.get('/:id', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    // 获取客户订单统计
    const orders = await Order.find({ customerId: customer._id });
    const orderStats = {
      totalOrders: orders.length,
      totalAmount: orders.reduce((sum, order) => sum + order.totalAmount, 0),
      lastOrderDate: orders.length > 0 ? orders[orders.length - 1].orderDate : null
    };

    res.json({ customer, orderStats });
  } catch (error) {
    res.status(500).json({ message: '获取客户详情失败', error: error.message });
  }
});

// 获取客户订单历史
router.get('/:id/orders', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const orders = await Order.find({ customerId: req.params.id })
      .sort({ orderDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments({ customerId: req.params.id });

    res.json({
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取订单历史失败', error: error.message });
  }
});

// 创建客户
router.post('/', auth, requireRoles('admin', 'manager', 'sales'), async (req, res) => {
  try {
    const customer = new Customer(req.body);
    await customer.save();
    res.status(201).json({ message: '客户创建成功', customer });
  } catch (error) {
    res.status(400).json({ message: '创建客户失败', error: error.message });
  }
});

// 导入客户数据
router.post('/import', auth, requireRoles('admin', 'manager', 'sales'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传文件' });
    }

    const headers = [
      { key: 'name', label: '姓名' },
      { key: 'company', label: '公司' },
      { key: 'email', label: '邮箱' },
      { key: 'phone', label: '电话' },
      { key: 'industry', label: '行业' },
      { key: 'address.province', label: '省份' },
      { key: 'address.city', label: '城市' },
      { key: 'address.district', label: '区县' },
      { key: 'address.detail', label: '详细地址' },
      { key: 'customerType', label: '客户类型' },
      { key: 'customerValue', label: '客户价值' },
      { key: 'tags', label: '标签' },
      { key: 'notes', label: '备注' }
    ];

    const importedData = importFromExcel(req.file.buffer, headers, {
      skipFirstRow: true,
      validate: (item, rowIndex) => {
        return validateRequiredFields(item, ['name', 'company', 'email', 'phone']);
      }
    });

    const results = {
      success: [],
      failed: [],
      total: importedData.length
    };

    for (const item of importedData) {
      try {
        // 处理标签（如果是字符串，转换为数组）
        if (item.tags && typeof item.tags === 'string') {
          item.tags = item.tags.split(',').map(t => t.trim()).filter(t => t);
        }

        // 检查邮箱是否已存在
        const existing = await Customer.findOne({ email: item.email });
        if (existing) {
          results.failed.push({
            row: item._rowIndex || '未知',
            data: item,
            error: '邮箱已存在'
          });
          continue;
        }

        const customer = new Customer(item);
        await customer.save();
        results.success.push(customer);
      } catch (error) {
        results.failed.push({
          row: item._rowIndex || '未知',
          data: item,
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

// 批量更新客户
router.put('/batch/update', auth, requireRoles('admin', 'manager', 'sales'), async (req, res) => {
  try {
    const { ids, updates } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请选择要更新的客户' });
    }

    const result = await Customer.updateMany(
      { _id: { $in: ids } },
      { $set: updates }
    );

    res.json({ message: `成功更新 ${result.modifiedCount} 个客户`, result });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
});

// 更新客户
router.put('/:id', auth, requireRoles('admin', 'manager', 'sales'), async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }
    res.json({ message: '客户更新成功', customer });
  } catch (error) {
    res.status(400).json({ message: '更新客户失败', error: error.message });
  }
});

// 批量删除客户
router.delete('/batch/delete', auth, requireRoles('admin', 'manager', 'sales'), async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请选择要删除的客户' });
    }

    const result = await Customer.deleteMany({ _id: { $in: ids } });
    res.json({ message: `成功删除 ${result.deletedCount} 个客户`, result });
  } catch (error) {
    res.status(500).json({ message: '批量删除失败', error: error.message });
  }
});

// 删除客户
router.delete('/:id', auth, requireRoles('admin', 'manager', 'sales'), async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }
    res.json({ message: '客户删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除客户失败', error: error.message });
  }
});

module.exports = router;
