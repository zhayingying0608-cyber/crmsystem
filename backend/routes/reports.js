const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Product = require('../models/Product');
const Opportunity = require('../models/Opportunity');
const Contract = require('../models/Contract');
const Inventory = require('../models/Inventory');
const auth = require('../middleware/auth');
const PDFDocument = require('pdfkit');

// 销售报表
router.get('/sales', auth, async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'month', customerId, status } = req.query;
    
    const matchQuery = {};
    if (startDate || endDate) {
      matchQuery.orderDate = {};
      if (startDate) matchQuery.orderDate.$gte = new Date(startDate);
      if (endDate) matchQuery.orderDate.$lte = new Date(endDate);
    }
    if (customerId) matchQuery.customerId = customerId;
    if (status) matchQuery.status = status;

    let groupFormat = {};
    if (groupBy === 'day') {
      groupFormat = {
        year: { $year: '$orderDate' },
        month: { $month: '$orderDate' },
        day: { $dayOfMonth: '$orderDate' }
      };
    } else if (groupBy === 'month') {
      groupFormat = {
        year: { $year: '$orderDate' },
        month: { $month: '$orderDate' }
      };
    } else if (groupBy === 'year') {
      groupFormat = {
        year: { $year: '$orderDate' }
      };
    }

    const salesData = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: groupFormat,
          totalAmount: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
          avgAmount: { $avg: '$totalAmount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // 按客户统计
    const customerStats = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$customerId',
          totalAmount: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'customers',
          localField: '_id',
          foreignField: '_id',
          as: 'customer'
        }
      },
      { $unwind: '$customer' }
    ]);

    // 按产品统计
    const productStats = await Order.aggregate([
      { $match: matchQuery },
      { $unwind: '$products' },
      {
        $group: {
          _id: '$products.productId',
          totalQuantity: { $sum: '$products.quantity' },
          totalAmount: { $sum: '$products.subtotal' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' }
    ]);

    res.json({
      salesData,
      customerStats,
      productStats,
      summary: {
        totalAmount: salesData.reduce((sum, item) => sum + item.totalAmount, 0),
        totalOrders: salesData.reduce((sum, item) => sum + item.orderCount, 0),
        avgOrderAmount: salesData.length > 0 
          ? salesData.reduce((sum, item) => sum + item.totalAmount, 0) / salesData.reduce((sum, item) => sum + item.orderCount, 0)
          : 0
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取销售报表失败', error: error.message });
  }
});

// 客户分析报表
router.get('/customers', auth, async (req, res) => {
  try {
    const { startDate, endDate, customerType, industry } = req.query;
    
    const matchQuery = {};
    if (customerType) matchQuery.customerType = customerType;
    if (industry) matchQuery.industry = industry;

    // 客户统计
    const customerStats = await Customer.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$customerType',
          count: { $sum: 1 }
        }
      }
    ]);

    // 行业分布
    const industryStats = await Customer.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$industry',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // 客户价值分析（基于订单）
    const orderMatch = {};
    if (startDate || endDate) {
      orderMatch.orderDate = {};
      if (startDate) orderMatch.orderDate.$gte = new Date(startDate);
      if (endDate) orderMatch.orderDate.$lte = new Date(endDate);
    }

    const customerValue = await Order.aggregate([
      { $match: orderMatch },
      {
        $group: {
          _id: '$customerId',
          totalAmount: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
          avgAmount: { $avg: '$totalAmount' },
          lastOrderDate: { $max: '$orderDate' }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 20 },
      {
        $lookup: {
          from: 'customers',
          localField: '_id',
          foreignField: '_id',
          as: 'customer'
        }
      },
      { $unwind: '$customer' }
    ]);

    res.json({
      customerStats,
      industryStats,
      topCustomers: customerValue
    });
  } catch (error) {
    res.status(500).json({ message: '获取客户分析报表失败', error: error.message });
  }
});

// 产品分析报表
router.get('/products', auth, async (req, res) => {
  try {
    const { startDate, endDate, category, status } = req.query;
    
    const matchQuery = {};
    if (category) matchQuery.category = category;
    if (status) matchQuery.status = status;

    // 产品分类统计
    const categoryStats = await Product.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalStock: { $sum: '$stock' },
          avgPrice: { $avg: '$price' }
        }
      }
    ]);

    // 产品销售统计
    const orderMatch = {};
    if (startDate || endDate) {
      orderMatch.orderDate = {};
      if (startDate) orderMatch.orderDate.$gte = new Date(startDate);
      if (endDate) orderMatch.orderDate.$lte = new Date(endDate);
    }

    const productSales = await Order.aggregate([
      { $match: orderMatch },
      { $unwind: '$products' },
      {
        $group: {
          _id: '$products.productId',
          totalQuantity: { $sum: '$products.quantity' },
          totalAmount: { $sum: '$products.subtotal' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { totalAmount: -1 } },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: '$product' }
    ]);

    // 库存分析
    const inventoryStats = await Inventory.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' }
        }
      }
    ]);

    res.json({
      categoryStats,
      productSales,
      inventoryStats
    });
  } catch (error) {
    res.status(500).json({ message: '获取产品分析报表失败', error: error.message });
  }
});

// 综合报表
router.get('/comprehensive', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const matchQuery = {};
    if (startDate || endDate) {
      matchQuery.orderDate = {};
      if (startDate) matchQuery.orderDate.$gte = new Date(startDate);
      if (endDate) matchQuery.orderDate.$lte = new Date(endDate);
    }

    // 销售概览
    const salesOverview = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
          avgAmount: { $avg: '$totalAmount' }
        }
      }
    ]);

    // 订单状态分布
    const statusDistribution = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    // 支付状态分布
    const paymentDistribution = await Order.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    // 销售机会统计
    const opportunityMatch = {};
    if (startDate || endDate) {
      opportunityMatch.createdAt = {};
      if (startDate) opportunityMatch.createdAt.$gte = new Date(startDate);
      if (endDate) opportunityMatch.createdAt.$lte = new Date(endDate);
    }

    const opportunityStats = await Opportunity.aggregate([
      { $match: opportunityMatch },
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          totalValue: { $sum: '$expectedValue' }
        }
      }
    ]);

    // 合同统计
    const contractMatch = {};
    if (startDate || endDate) {
      contractMatch.signDate = {};
      if (startDate) contractMatch.signDate.$gte = new Date(startDate);
      if (endDate) contractMatch.signDate.$lte = new Date(endDate);
    }

    const contractStats = await Contract.aggregate([
      { $match: contractMatch },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' }
        }
      }
    ]);

    res.json({
      salesOverview: salesOverview[0] || {},
      statusDistribution,
      paymentDistribution,
      opportunityStats,
      contractStats
    });
  } catch (error) {
    res.status(500).json({ message: '获取综合报表失败', error: error.message });
  }
});

// 导出PDF报表
router.get('/export/pdf', auth, async (req, res) => {
  try {
    const { type, startDate, endDate } = req.query;
    
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=报表_${type}_${new Date().toISOString().split('T')[0]}.pdf`);
    
    doc.pipe(res);

    // 标题
    doc.fontSize(20).text('CRM系统报表', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`报表类型: ${type}`, { align: 'center' });
    if (startDate || endDate) {
      doc.text(`时间范围: ${startDate || '开始'} 至 ${endDate || '结束'}`, { align: 'center' });
    }
    doc.text(`生成时间: ${new Date().toLocaleString('zh-CN')}`, { align: 'center' });
    doc.moveDown(2);

    // 根据类型生成不同报表
    if (type === 'sales') {
      const salesData = await Order.aggregate([
        {
          $match: {
            orderDate: {
              $gte: startDate ? new Date(startDate) : new Date(0),
              $lte: endDate ? new Date(endDate) : new Date()
            }
          }
        },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$totalAmount' },
            orderCount: { $sum: 1 }
          }
        }
      ]);

      doc.fontSize(16).text('销售报表', { underline: true });
      doc.moveDown();
      if (salesData[0]) {
        doc.fontSize(12).text(`总销售额: ¥${salesData[0].totalAmount.toLocaleString()}`);
        doc.text(`订单总数: ${salesData[0].orderCount}`);
      }
    } else if (type === 'customers') {
      const customerCount = await Customer.countDocuments();
      doc.fontSize(16).text('客户报表', { underline: true });
      doc.moveDown();
      doc.fontSize(12).text(`客户总数: ${customerCount}`);
    } else {
      doc.fontSize(16).text('综合报表', { underline: true });
      doc.moveDown();
      doc.fontSize(12).text('报表内容...');
    }

    doc.end();
  } catch (error) {
    res.status(500).json({ message: '导出PDF报表失败', error: error.message });
  }
});

module.exports = router;

