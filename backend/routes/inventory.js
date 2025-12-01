const express = require('express');
const router = express.Router();
const Inventory = require('../models/Inventory');
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const User = require('../models/User');

// 获取所有库存记录
router.get('/', auth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      productId = '', 
      type = '', 
      startDate = '', 
      endDate = '',
      search = ''
    } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (productId) query.productId = productId;
    if (type) query.type = type;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    if (search) {
      query.$or = [
        { productName: { $regex: search, $options: 'i' } },
        { productCode: { $regex: search, $options: 'i' } },
        { relatedOrderNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const inventories = await Inventory.find(query)
      .populate('productId', 'name code unit')
      .populate('operator', 'name username')
      .populate('relatedOrderId', 'orderNumber')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Inventory.countDocuments(query);

    res.json({
      inventories,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取库存记录失败', error: error.message });
  }
});

// 获取单个库存记录
router.get('/:id', auth, async (req, res) => {
  try {
    const inventory = await Inventory.findById(req.params.id)
      .populate('productId', 'name code unit stock')
      .populate('operator', 'name username')
      .populate('relatedOrderId', 'orderNumber');
    if (!inventory) {
      return res.status(404).json({ message: '库存记录不存在' });
    }
    res.json({ inventory });
  } catch (error) {
    res.status(500).json({ message: '获取库存记录失败', error: error.message });
  }
});

// 创建库存记录（入库/出库/调整）
router.post('/', auth, async (req, res) => {
  try {
    const { productId, type, quantity, reason, relatedOrderId, notes, unitCost } = req.body;
    
    if (!productId || !type || quantity === undefined) {
      return res.status(400).json({ message: '缺少必要参数' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: '产品不存在' });
    }

    const beforeStock = product.stock || 0;
    let afterStock = beforeStock;

    // 根据类型计算库存
    if (type === '入库' || type === '调整') {
      afterStock = beforeStock + quantity;
    } else if (type === '出库') {
      afterStock = beforeStock - quantity;
      if (afterStock < 0) {
        return res.status(400).json({ message: '库存不足' });
      }
    } else if (type === '盘点') {
      afterStock = quantity; // 盘点直接设置为指定数量
    }

    // 获取操作人信息
    const operator = await User.findById(req.user.userId);
    if (!operator) {
      return res.status(404).json({ message: '操作人不存在' });
    }

    // 计算成本（如果提供了单价，使用提供的单价；否则使用产品成本）
    const cost = unitCost !== undefined ? unitCost : (product.cost || 0);
    const totalCost = cost * Math.abs(quantity);

    // 创建库存记录
    const inventory = new Inventory({
      productId,
      productName: product.name,
      productCode: product.code,
      type,
      quantity: Math.abs(quantity),
      beforeStock,
      afterStock,
      unit: product.unit,
      reason: reason || '其他',
      relatedOrderId,
      operator: req.user.userId,
      operatorName: operator.name || operator.username,
      notes,
      unitCost: cost,
      totalCost: totalCost
    });

    // 更新产品库存
    product.stock = afterStock;
    await product.save();

    // 如果有关联订单，更新订单号
    if (relatedOrderId) {
      const Order = require('../models/Order');
      const order = await Order.findById(relatedOrderId);
      if (order) {
        inventory.relatedOrderNumber = order.orderNumber;
      }
    }

    await inventory.save();

    res.status(201).json({ 
      message: '库存操作成功', 
      inventory,
      product: {
        id: product._id,
        name: product.name,
        stock: product.stock
      }
    });
  } catch (error) {
    res.status(400).json({ message: '库存操作失败', error: error.message });
  }
});

// 获取产品库存统计
router.get('/stats/product/:productId', auth, async (req, res) => {
  try {
    const { productId } = req.params;
    const { startDate, endDate } = req.query;

    const query = { productId };
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const stats = await Inventory.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$type',
          totalQuantity: { $sum: '$quantity' },
          count: { $sum: 1 }
        }
      }
    ]);

    const product = await Product.findById(productId);
    
    res.json({
      product: {
        id: product?._id,
        name: product?.name,
        code: product?.code,
        currentStock: product?.stock || 0
      },
      stats
    });
  } catch (error) {
    res.status(500).json({ message: '获取库存统计失败', error: error.message });
  }
});

// 获取库存预警（低库存产品）
router.get('/alerts/low-stock', auth, async (req, res) => {
  try {
    const { threshold = 10 } = req.query;
    
    const products = await Product.find({
      stock: { $lte: parseInt(threshold) },
      status: '在售'
    }).sort({ stock: 1 });

    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: '获取库存预警失败', error: error.message });
  }
});

// 获取库存成本统计
router.get('/stats/cost', auth, async (req, res) => {
  try {
    const { startDate, endDate, productId } = req.query;
    
    const query = {};
    if (productId) query.productId = productId;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const stats = await Inventory.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$type',
          totalCost: { $sum: { $ifNull: ['$totalCost', 0] } },
          totalQuantity: { $sum: '$quantity' },
          count: { $sum: 1 }
        }
      }
    ]);

    const totalCost = await Inventory.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          total: { $sum: { $ifNull: ['$totalCost', 0] } }
        }
      }
    ]);

    res.json({
      stats,
      totalCost: totalCost[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ message: '获取成本统计失败', error: error.message });
  }
});

// 批量盘点
router.post('/batch-check', auth, async (req, res) => {
  try {
    const { items } = req.body; // [{ productId, actualStock }]
    
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: '盘点数据不能为空' });
    }

    const operator = await User.findById(req.user.userId);
    const results = [];

    for (const item of items) {
      const { productId, actualStock } = item;
      const product = await Product.findById(productId);
      
      if (!product) continue;

      const beforeStock = product.stock || 0;
      const difference = actualStock - beforeStock;

      if (difference !== 0) {
        const inventory = new Inventory({
          productId,
          productName: product.name,
          productCode: product.code,
          type: '盘点',
          quantity: Math.abs(difference),
          beforeStock,
          afterStock: actualStock,
          unit: product.unit,
          reason: '盘点差异',
          operator: req.user.userId,
          operatorName: operator.name || operator.username,
          notes: `盘点调整：${difference > 0 ? '盘盈' : '盘亏'}${Math.abs(difference)}${product.unit}`
        });

        product.stock = actualStock;
        await product.save();
        await inventory.save();

        results.push({
          productId: product._id,
          productName: product.name,
          beforeStock,
          afterStock: actualStock,
          difference
        });
      }
    }

    res.json({ 
      message: '批量盘点完成', 
      count: results.length,
      results 
    });
  } catch (error) {
    res.status(400).json({ message: '批量盘点失败', error: error.message });
  }
});

module.exports = router;

