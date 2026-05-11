const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Opportunity = require('../models/Opportunity');
const FollowUp = require('../models/FollowUp');
const auth = require('../middleware/auth');

// 综合统计（用于大屏/数据分析页）
router.get('/summary', auth, async (req, res) => {
  try {
    const [ordersCount, customers, contracts, opportunities] = await Promise.all([
      Order.countDocuments(),
      Customer.countDocuments(),
      require('../models/Contract').countDocuments(),
      Opportunity.countDocuments()
    ]);

    const totalAgg = await Order.aggregate([
      { $group: { _id: null, total: { $sum: '$totalAmount' }, avg: { $avg: '$totalAmount' } } }
    ]);

    const priceRange = await Order.aggregate([
      { $group: { _id: '$vehicleInfo.priceRange', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const condition = await Order.aggregate([
      { $group: { _id: '$vehicleInfo.condition', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const fuelType = await Order.aggregate([
      { $group: { _id: '$vehicleInfo.fuelType', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const color = await Order.aggregate([
      { $group: { _id: '$vehicleInfo.color', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    const topManufacturer = await Order.aggregate([
      { $group: { _id: '$vehicleInfo.manufacturer', count: { $sum: 1 }, amt: { $sum: '$totalAmount' } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    const mileage = await Order.aggregate([
      {
        $group: {
          _id: null,
          avgMiles: { $avg: '$vehicleInfo.milesNumber' },
          maxMiles: { $max: '$vehicleInfo.milesNumber' },
          minMiles: { $min: '$vehicleInfo.milesNumber' }
        }
      }
    ]);

    const highMileage = await Order.countDocuments({ 'vehicleInfo.isHighMileage': true });
    const newVehicle = await Order.countDocuments({ 'vehicleInfo.isNewVehicle': true });

    // 车型Top10（按订单数）
    const topModels = await Order.aggregate([
      { $match: { 'vehicleInfo.model': { $exists: true, $ne: null } } },
      {
        $group: {
          _id: {
            manufacturer: '$vehicleInfo.manufacturer',
            model: '$vehicleInfo.model'
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $project: {
          _id: 0,
          name: { $concat: ['$_id.manufacturer', ' ', '$_id.model'] },
          count: 1,
          totalAmount: 1
        }
      }
    ]);

    // 年份分布
    const yearDistribution = await Order.aggregate([
      { $match: { 'vehicleInfo.year': { $exists: true, $ne: null } } },
      { $group: { _id: '$vehicleInfo.year', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      ordersCount,
      customers,
      contracts,
      opportunities,
      total: totalAgg[0] || {},
      priceRange,
      condition,
      fuelType,
      color,
      topManufacturer,
      topModels,
      yearDistribution,
      mileage: mileage[0] || {},
      highMileage,
      newVehicle
    });
  } catch (error) {
    res.status(500).json({ message: '获取综合统计失败', error: error.message });
  }
});

// 获取仪表盘数据
router.get('/dashboard', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.orderDate = {};
      if (startDate && !isNaN(new Date(startDate).getTime())) dateQuery.orderDate.$gte = new Date(startDate);
      if (endDate && !isNaN(new Date(endDate).getTime())) dateQuery.orderDate.$lte = new Date(endDate);
      if (Object.keys(dateQuery.orderDate).length === 0) delete dateQuery.orderDate;
    }

    // 基础统计
    const totalCustomers = await Customer.countDocuments();
    const totalOrders = await Order.countDocuments(dateQuery);
    const totalRevenue = await Order.aggregate([
      { $match: dateQuery },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    // 客户增长趋势（按年份聚合）
    const customerGrowth = await Customer.aggregate([
      {
        $group: {
          _id: { year: { $year: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1 } }
    ]);

    // 销售趋势
    const salesTrend = await Order.aggregate([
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
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 }
    ]);

    // 客户类型分布
    const customerTypeDistribution = await Customer.aggregate([
      { $group: { _id: '$customerType', count: { $sum: 1 } } }
    ]);

    // 客户价值分布
    const customerValueDistribution = await Customer.aggregate([
      { $group: { _id: '$customerValue', count: { $sum: 1 } } }
    ]);

    // 行业分布
    const industryDistribution = await Customer.aggregate([
      { $group: { _id: '$industry', count: { $sum: 1 } } }
    ]);

    // 订单状态分布
    const orderStatusDistribution = await Order.aggregate([
      { $match: dateQuery },
      { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } }
    ]);

    // 热门产品
    const topProducts = await Product.find()
      .sort({ salesCount: -1 })
      .limit(10)
      .select('name code salesCount price');

    // 高价值客户
    const topCustomers = await Customer.find()
      .sort({ totalAmount: -1 })
      .limit(10)
      .select('name company totalAmount totalOrders customerValue');

    res.json({
      overview: {
        totalCustomers,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0
      },
      trends: {
        customerGrowth,
        salesTrend
      },
      distributions: {
        customerType: customerTypeDistribution,
        customerValue: customerValueDistribution,
        industry: industryDistribution,
        orderStatus: orderStatusDistribution
      },
      topLists: {
        products: topProducts,
        customers: topCustomers
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取仪表盘数据失败', error: error.message });
  }
});

// 客户行为分析
router.get('/customer-behavior', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.orderDate = {};
      if (startDate) dateQuery.orderDate.$gte = new Date(startDate);
      if (endDate) dateQuery.orderDate.$lte = new Date(endDate);
    }

    // 客户生命周期分析
    const lifecycleAnalysis = await Customer.aggregate([
      {
        $group: {
          _id: '$customerType',
          count: { $sum: 1 },
          avgOrders: { $avg: '$totalOrders' },
          avgAmount: { $avg: '$totalAmount' }
        }
      }
    ]);

    // 客户购买频率分析
    const purchaseFrequency = await Order.aggregate([
      { $match: dateQuery },
      {
        $group: {
          _id: '$customerId',
          orderCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      },
      {
        $bucket: {
          groupBy: '$orderCount',
          boundaries: [0, 1, 3, 5, 10, 100],
          default: '10+',
          output: {
            count: { $sum: 1 },
            totalAmount: { $sum: '$totalAmount' }
          }
        }
      }
    ]);

    // 客户价值分析
    const valueAnalysis = await Customer.aggregate([
      {
        $group: {
          _id: '$customerValue',
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          avgRevenue: { $avg: '$totalAmount' }
        }
      }
    ]);

    res.json({
      lifecycle: lifecycleAnalysis,
      purchaseFrequency,
      valueAnalysis
    });
  } catch (error) {
    res.status(500).json({ message: '客户行为分析失败', error: error.message });
  }
});

// 销售预测分析
router.get('/sales-forecast', auth, async (req, res) => {
  try {
    // 获取过去12个月的销售数据
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const historicalSales = await Order.aggregate([
      {
        $match: {
          orderDate: { $gte: twelveMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$orderDate' },
            month: { $month: '$orderDate' }
          },
          amount: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // 简单线性回归预测（未来3个月）
    const forecast = [];
    if (historicalSales.length >= 3) {
      const recentMonths = historicalSales.slice(-3);
      const totalGrowth = recentMonths.reduce((sum, month, index) => {
        if (index > 0 && recentMonths[index - 1].amount !== 0) {
          return sum + (month.amount - recentMonths[index - 1].amount) / recentMonths[index - 1].amount;
        }
        return sum;
      }, 0);
      const avgGrowth = recentMonths.length > 1 ? totalGrowth / (recentMonths.length - 1) : 0;

      const lastMonth = historicalSales[historicalSales.length - 1];
      for (let i = 1; i <= 3; i++) {
        const predictedAmount = lastMonth.amount * Math.pow(1 + avgGrowth, i);
        forecast.push({
          month: i,
          predictedAmount: Math.round(predictedAmount),
          growthRate: avgGrowth * 100
        });
      }
    }

    res.json({
      historical: historicalSales,
      forecast
    });
  } catch (error) {
    res.status(500).json({ message: '销售预测分析失败', error: error.message });
  }
});

// 客户细分分析
router.get('/customer-segmentation', auth, async (req, res) => {
  try {
    // RFM分析（最近购买时间、购买频率、购买金额）
    const customers = await Customer.find().select('name company totalOrders totalAmount lastOrderDate');

    const now = new Date();
    const segments = {
      '重要价值客户': [],
      '重要发展客户': [],
      '重要保持客户': [],
      '重要挽留客户': [],
      '一般价值客户': [],
      '一般发展客户': [],
      '一般保持客户': [],
      '一般挽留客户': []
    };

    customers.forEach(customer => {
      const daysSinceLastOrder = customer.lastOrderDate
        ? Math.floor((now - customer.lastOrderDate) / (1000 * 60 * 60 * 24))
        : 999;

      const recency = daysSinceLastOrder <= 30 ? 'R高' : daysSinceLastOrder <= 90 ? 'R中' : 'R低';
      const frequency = customer.totalOrders >= 10 ? 'F高' : customer.totalOrders >= 5 ? 'F中' : 'F低';
      const monetary = customer.totalAmount >= 100000 ? 'M高' : customer.totalAmount >= 50000 ? 'M中' : 'M低';

      let segment = '';
      if (recency === 'R高' && frequency === 'F高' && monetary === 'M高') segment = '重要价值客户';
      else if (recency === 'R高' && frequency === 'F低' && monetary === 'M高') segment = '重要发展客户';
      else if (recency === 'R中' && frequency === 'F高' && monetary === 'M高') segment = '重要保持客户';
      else if (recency === 'R低' && frequency === 'F高' && monetary === 'M高') segment = '重要挽留客户';
      else if (recency === 'R高' && frequency === 'F高' && monetary === 'M中') segment = '一般价值客户';
      else if (recency === 'R高' && frequency === 'F低' && monetary === 'M中') segment = '一般发展客户';
      else if (recency === 'R中' && frequency === 'F高' && monetary === 'M中') segment = '一般保持客户';
      else segment = '一般挽留客户';

      segments[segment].push({
        name: customer.name,
        company: customer.company,
        totalOrders: customer.totalOrders,
        totalAmount: customer.totalAmount,
        daysSinceLastOrder
      });
    });

    const segmentStats = Object.keys(segments).map(segment => ({
      segment,
      count: segments[segment].length,
      totalAmount: segments[segment].reduce((sum, c) => sum + c.totalAmount, 0)
    }));

    res.json({
      segments: segmentStats,
      details: segments
    });
  } catch (error) {
    res.status(500).json({ message: '客户细分分析失败', error: error.message });
  }
});

// 销售漏斗分析（基于销售机会阶段）
router.get('/sales-funnel', auth, async (req, res) => {
  try {
    const stages = [
      '初步接触',
      '需求分析',
      '方案报价',
      '商务谈判',
      '合同签署',
      '已成交',
      '已丢失'
    ];

    const funnelData = await Opportunity.aggregate([
      {
        $group: {
          _id: '$stage',
          count: { $sum: 1 },
          totalExpectedAmount: { $sum: '$expectedAmount' }
        }
      }
    ]);

    const stageMap = funnelData.reduce((acc, item) => {
      acc[item._id] = item;
      return acc;
    }, {});

    const result = stages.map(stage => ({
      stage,
      count: stageMap[stage]?.count || 0,
      totalExpectedAmount: stageMap[stage]?.totalExpectedAmount || 0
    }));

    res.json({ stages: result });
  } catch (error) {
    res.status(500).json({ message: '销售漏斗分析失败', error: error.message });
  }
});

// 销售KPI分析（按负责人统计订单和机会）
router.get('/sales-kpi', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const orderDateQuery = {};
    if (startDate || endDate) {
      orderDateQuery.orderDate = {};
      if (startDate) orderDateQuery.orderDate.$gte = new Date(startDate);
      if (endDate) orderDateQuery.orderDate.$lte = new Date(endDate);
    }

    // 订单维度（需要在订单中有 assignedToName 字段，或根据业务后续扩展）
    const orderKpi = await Order.aggregate([
      { $match: orderDateQuery },
      {
        $group: {
          _id: '$customerName', // 暂时按客户维度统计，可根据后续需求改为销售人员
          orderCount: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      },
      { $sort: { totalAmount: -1 } },
      { $limit: 20 }
    ]);

    // 销售机会维度（按负责人统计）
    const opportunityKpi = await Opportunity.aggregate([
      {
        $group: {
          _id: '$assignedToName',
          opportunityCount: { $sum: 1 },
          totalExpectedAmount: { $sum: '$expectedAmount' }
        }
      },
      { $sort: { totalExpectedAmount: -1 } }
    ]);

    res.json({
      orders: orderKpi,
      opportunities: opportunityKpi
    });
  } catch (error) {
    res.status(500).json({ message: '销售KPI分析失败', error: error.message });
  }
});

// 跟进统计分析（基于跟进记录）
router.get('/follow-up-stats', auth, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateQuery = {};
    if (startDate || endDate) {
      dateQuery.followUpDate = {};
      if (startDate && !isNaN(new Date(startDate).getTime())) dateQuery.followUpDate.$gte = new Date(startDate);
      if (endDate && !isNaN(new Date(endDate).getTime())) dateQuery.followUpDate.$lte = new Date(endDate);
      if (Object.keys(dateQuery.followUpDate).length === 0) delete dateQuery.followUpDate;
    }

    // 跟进记录数量趋势（按日）
    const followUpTrend = await FollowUp.aggregate([
      {
        $match: dateQuery
      },
      {
        $group: {
          _id: {
            year: { $year: '$followUpDate' },
            month: { $month: '$followUpDate' },
            day: { $dayOfMonth: '$followUpDate' }
          },
          total: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    // 跟进记录状态分布
    const followUpStatus = await FollowUp.aggregate([
      {
        $match: dateQuery
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // 责任人维度统计
    const followUpByOwner = await FollowUp.aggregate([
      {
        $match: dateQuery
      },
      {
        $group: {
          _id: '$userName',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      trend: followUpTrend,
      status: followUpStatus,
      owners: followUpByOwner
    });
  } catch (error) {
    res.status(500).json({ message: '跟进统计分析失败', error: error.message });
  }
});

module.exports = router;

