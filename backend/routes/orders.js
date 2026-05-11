const express = require('express');
const router = express.Router();
const multer = require('multer');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const { exportToExcel, importFromExcel, validateRequiredFields } = require('../utils/importExport');

// 配置multer用于文件上传
const upload = multer({ storage: multer.memoryStorage() });

// 生成订单号
function generateOrderNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `ORD${year}${month}${day}${random}`;
}

// 获取所有订单
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', customerId = '', startDate = '', endDate = '', priceRange = '', condition = '', isNewVehicle = '', isHighMileage = '', milesRange = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) query.status = status;
    if (customerId) query.customerId = customerId;
    if (startDate || endDate) {
      query.orderDate = {};
      if (startDate) query.orderDate.$gte = new Date(startDate);
      if (endDate) query.orderDate.$lte = new Date(endDate);
    }

    // vehicleInfo 嵌套字段筛选
    if (priceRange) query['vehicleInfo.priceRange'] = priceRange;
    if (condition) query['vehicleInfo.condition'] = condition;
    if (isNewVehicle === 'true') query['vehicleInfo.isNewVehicle'] = true;
    if (isHighMileage === 'true') query['vehicleInfo.isHighMileage'] = true;
    if (milesRange) {
      switch (milesRange) {
        case 'low':
          query['vehicleInfo.milesNumber'] = { $lt: 50000 };
          break;
        case 'medium':
          query['vehicleInfo.milesNumber'] = { $gte: 50000, $lt: 100000 };
          break;
        case 'high':
          query['vehicleInfo.milesNumber'] = { $gte: 100000, $lt: 150000 };
          break;
        case 'veryHigh':
          query['vehicleInfo.milesNumber'] = { $gte: 150000 };
          break;
      }
    }

    const orders = await Order.find(query)
      .populate('customerId', 'name company')
      .sort({ orderDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(query);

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
    res.status(500).json({ message: '获取订单列表失败', error: error.message });
  }
});

// 获取订单统计
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.orderDate = {};
      if (startDate) dateQuery.orderDate.$gte = new Date(startDate);
      if (endDate) dateQuery.orderDate.$lte = new Date(endDate);
    }

    const totalOrders = await Order.countDocuments(dateQuery);
    const totalAmount = await Order.aggregate([
      { $match: dateQuery },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const ordersByStatus = await Order.aggregate([
      { $match: dateQuery },
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } }
    ]);

    const monthlySales = await Order.aggregate([
      { $match: dateQuery },
      {
        $group: {
          _id: {
            year: { $year: '$orderDate' },
            month: { $month: '$orderDate' }
          },
          count: { $sum: 1 },
          amount: { $sum: '$totalAmount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      totalOrders,
      totalAmount: totalAmount[0]?.total || 0,
      byStatus: ordersByStatus,
      monthlySales
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
});

// 导出订单数据
router.get('/export', auth, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('customerId', 'name company')
      .sort({ orderDate: -1 });

    // 将订单数据扁平化，每个产品一行
    const exportData = [];
    orders.forEach(order => {
      if (order.products && order.products.length > 0) {
        order.products.forEach((product, index) => {
          exportData.push({
            orderNumber: order.orderNumber,
            customerName: order.customerName || (order.customerId && order.customerId.name) || '',
            customerCompany: order.customerId && order.customerId.company || '',
            productName: product.productName || '',
            quantity: product.quantity || 0,
            unitPrice: product.unitPrice || 0,
            subtotal: product.subtotal || 0,
            totalAmount: index === 0 ? order.totalAmount : '', // 只在第一行显示总金额
            status: index === 0 ? order.status : '',
            orderDate: index === 0 ? order.orderDate : '',
            deliveryDate: index === 0 ? order.deliveryDate : '',
            paymentStatus: index === 0 ? order.paymentStatus : '',
            paymentMethod: index === 0 ? order.paymentMethod : '',
            notes: index === 0 ? order.notes : ''
          });
        });
      } else {
        // 如果没有产品，至少导出一条记录
        exportData.push({
          orderNumber: order.orderNumber,
          customerName: order.customerName || (order.customerId && order.customerId.name) || '',
          customerCompany: order.customerId && order.customerId.company || '',
          productName: '',
          quantity: 0,
          unitPrice: 0,
          subtotal: 0,
          totalAmount: order.totalAmount,
          status: order.status,
          orderDate: order.orderDate,
          deliveryDate: order.deliveryDate,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          notes: order.notes
        });
      }
    });

    const headers = [
      { key: 'orderNumber', label: '订单号' },
      { key: 'customerName', label: '客户姓名' },
      { key: 'customerCompany', label: '客户公司' },
      { key: 'productName', label: '产品名称' },
      { key: 'quantity', label: '数量' },
      { key: 'unitPrice', label: '单价' },
      { key: 'subtotal', label: '小计' },
      { key: 'totalAmount', label: '总金额' },
      { key: 'status', label: '订单状态' },
      { key: 'orderDate', label: '订单日期' },
      { key: 'deliveryDate', label: '交货日期' },
      { key: 'paymentStatus', label: '付款状态' },
      { key: 'paymentMethod', label: '付款方式' },
      { key: 'notes', label: '备注' }
    ];

    const excelBuffer = exportToExcel(exportData, headers, '订单数据');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=订单数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 下载订单导入模板
router.get('/import/template', auth, async (req, res) => {
  try {
    const headers = [
      { key: 'orderNumber', label: '订单号' },
      { key: 'customerEmail', label: '客户邮箱' },
      { key: 'productCode', label: '产品编码' },
      { key: 'quantity', label: '数量' },
      { key: 'deliveryDate', label: '交货日期' },
      { key: 'paymentMethod', label: '付款方式' },
      { key: 'notes', label: '备注' }
    ];

    const excelBuffer = exportToExcel([], headers, '订单导入模板');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=订单导入模板.xlsx');
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导入模板生成失败', error: error.message });
  }
});

// 获取单个订单
router.get('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customerId')
      .populate('products.productId');
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json({ order });
  } catch (error) {
    res.status(500).json({ message: '获取订单失败', error: error.message });
  }
});

// 创建订单
router.post('/', auth, async (req, res) => {
  try {
    const { customerId, products, deliveryDate, paymentMethod, notes } = req.body;

    // 验证客户
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ message: '客户不存在' });
    }

    // 验证产品并获取产品信息
    const productDetails = [];
    for (const item of products) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `产品 ${item.productId} 不存在` });
      }
      productDetails.push({
        productId: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: product.price
      });
    }

    const order = new Order({
      orderNumber: generateOrderNumber(),
      customerId,
      customerName: customer.name,
      products: productDetails,
      deliveryDate,
      paymentMethod,
      notes
    });

    await order.save();

    // 更新客户统计
    customer.totalOrders += 1;
    customer.totalAmount += order.totalAmount;
    customer.lastOrderDate = order.orderDate;
    await customer.save();

    // 更新产品销量
    for (const item of productDetails) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { salesCount: item.quantity }
      });
    }

    res.status(201).json({ message: '订单创建成功', order });
  } catch (error) {
    res.status(400).json({ message: '创建订单失败', error: error.message });
  }
});

// 导入订单数据（简化版，只导入基本信息）
router.post('/import', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传文件' });
    }

    const headers = [
      { key: 'orderNumber', label: '订单号' },
      { key: 'customerEmail', label: '客户邮箱' },
      { key: 'productCode', label: '产品编码' },
      { key: 'quantity', label: '数量' },
      { key: 'deliveryDate', label: '交货日期' },
      { key: 'paymentMethod', label: '付款方式' },
      { key: 'notes', label: '备注' }
    ];

    const importedData = importFromExcel(req.file.buffer, headers, {
      skipFirstRow: true,
      validate: (item, rowIndex) => {
        return validateRequiredFields(item, ['orderNumber', 'customerEmail', 'productCode', 'quantity']);
      }
    });

    const results = {
      success: [],
      failed: [],
      total: importedData.length
    };

    // 按订单号分组
    const orderMap = new Map();
    for (const item of importedData) {
      if (!orderMap.has(item.orderNumber)) {
        orderMap.set(item.orderNumber, {
          orderNumber: item.orderNumber,
          customerEmail: item.customerEmail,
          deliveryDate: item.deliveryDate,
          paymentMethod: item.paymentMethod,
          notes: item.notes,
          products: []
        });
      }
      orderMap.get(item.orderNumber).products.push({
        productCode: item.productCode,
        quantity: parseInt(item.quantity) || 1
      });
    }

    // 创建订单
    for (const [orderNumber, orderData] of orderMap) {
      try {
        // 查找客户
        const customer = await Customer.findOne({ email: orderData.customerEmail });
        if (!customer) {
          results.failed.push({
            orderNumber,
            error: '客户不存在'
          });
          continue;
        }

        // 检查订单号是否已存在
        const existingOrder = await Order.findOne({ orderNumber });
        if (existingOrder) {
          results.failed.push({
            orderNumber,
            error: '订单号已存在'
          });
          continue;
        }

        // 验证产品并获取产品信息
        const productDetails = [];
        for (const item of orderData.products) {
          const product = await Product.findOne({ code: item.productCode });
          if (!product) {
            throw new Error(`产品 ${item.productCode} 不存在`);
          }
          productDetails.push({
            productId: product._id,
            productName: product.name,
            quantity: item.quantity,
            unitPrice: product.price
          });
        }

        const order = new Order({
          orderNumber: orderData.orderNumber,
          customerId: customer._id,
          customerName: customer.name,
          products: productDetails,
          deliveryDate: orderData.deliveryDate ? new Date(orderData.deliveryDate) : undefined,
          paymentMethod: orderData.paymentMethod,
          notes: orderData.notes
        });

        await order.save();

        // 更新客户统计
        customer.totalOrders += 1;
        customer.totalAmount += order.totalAmount;
        customer.lastOrderDate = order.orderDate;
        await customer.save();

        // 更新产品销量
        for (const item of productDetails) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { salesCount: item.quantity }
          });
        }

        results.success.push(order);
      } catch (error) {
        results.failed.push({
          orderNumber,
          error: error.message
        });
      }
    }

    res.json({
      message: `导入完成：成功 ${results.success.length} 个订单，失败 ${results.failed.length} 个订单`,
      results
    });
  } catch (error) {
    res.status(500).json({ message: '导入失败', error: error.message });
  }
});

// 批量更新订单状态
router.put('/batch/update-status', auth, async (req, res) => {
  try {
    const { ids, status } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请选择要更新的订单' });
    }
    if (!status) {
      return res.status(400).json({ message: '请选择订单状态' });
    }

    const result = await Order.updateMany(
      { _id: { $in: ids } },
      { $set: { status } }
    );

    res.json({ message: `成功更新 ${result.modifiedCount} 个订单状态`, result });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
});

// 更新订单
router.put('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json({ message: '订单更新成功', order });
  } catch (error) {
    res.status(400).json({ message: '更新订单失败', error: error.message });
  }
});

// 批量删除订单
router.delete('/batch/delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请选择要删除的订单' });
    }

    const result = await Order.deleteMany({ _id: { $in: ids } });
    res.json({ message: `成功删除 ${result.deletedCount} 个订单`, result });
  } catch (error) {
    res.status(500).json({ message: '批量删除失败', error: error.message });
  }
});

// 删除订单
router.delete('/:id', auth, async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: '订单不存在' });
    }
    res.json({ message: '订单删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除订单失败', error: error.message });
  }
});

module.exports = router;
