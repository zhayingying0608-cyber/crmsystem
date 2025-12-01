const express = require('express');
const router = express.Router();
const multer = require('multer');
const Product = require('../models/Product');
const auth = require('../middleware/auth');
const { exportToExcel, importFromExcel, validateRequiredFields } = require('../utils/importExport');

// 配置multer用于文件上传
const upload = multer({ storage: multer.memoryStorage() });

// 获取所有产品
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', category = '', status = '' } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } }
      ];
    }
    if (category) query.category = category;
    if (status) query.status = status;

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: '获取产品列表失败', error: error.message });
  }
});

// 获取单个产品
router.get('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: '产品不存在' });
    }
    res.json({ product });
  } catch (error) {
    res.status(500).json({ message: '获取产品失败', error: error.message });
  }
});

// 创建产品
router.post('/', auth, async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json({ message: '产品创建成功', product });
  } catch (error) {
    res.status(400).json({ message: '创建产品失败', error: error.message });
  }
});

// 更新产品
router.put('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) {
      return res.status(404).json({ message: '产品不存在' });
    }
    res.json({ message: '产品更新成功', product });
  } catch (error) {
    res.status(400).json({ message: '更新产品失败', error: error.message });
  }
});

// 删除产品
router.delete('/:id', auth, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: '产品不存在' });
    }
    res.json({ message: '产品删除成功' });
  } catch (error) {
    res.status(500).json({ message: '删除产品失败', error: error.message });
  }
});

// 获取产品统计
router.get('/stats/overview', auth, async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();
    const productsByCategory = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);
    const topSellingProducts = await Product.find()
      .sort({ salesCount: -1 })
      .limit(10)
      .select('name code salesCount price');

    res.json({
      totalProducts,
      byCategory: productsByCategory,
      topSelling: topSellingProducts
    });
  } catch (error) {
    res.status(500).json({ message: '获取统计失败', error: error.message });
  }
});

// 获取库存预警产品
router.get('/stock/alert', auth, async (req, res) => {
  try {
    const { threshold = 10 } = req.query;
    const products = await Product.find({
      stock: { $lte: parseInt(threshold) },
      status: '在售'
    }).sort({ stock: 1 });

    res.json({ products, threshold: parseInt(threshold) });
  } catch (error) {
    res.status(500).json({ message: '获取库存预警失败', error: error.message });
  }
});

// 批量更新产品
router.put('/batch/update', auth, async (req, res) => {
  try {
    const { ids, updates } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请选择要更新的产品' });
    }

    const result = await Product.updateMany(
      { _id: { $in: ids } },
      { $set: updates }
    );

    res.json({ message: `成功更新 ${result.modifiedCount} 个产品`, result });
  } catch (error) {
    res.status(500).json({ message: '批量更新失败', error: error.message });
  }
});

// 批量删除产品
router.delete('/batch/delete', auth, async (req, res) => {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: '请选择要删除的产品' });
    }

    const result = await Product.deleteMany({ _id: { $in: ids } });
    res.json({ message: `成功删除 ${result.deletedCount} 个产品`, result });
  } catch (error) {
    res.status(500).json({ message: '批量删除失败', error: error.message });
  }
});

// 调整库存
router.put('/:id/stock', auth, async (req, res) => {
  try {
    const { stock, reason } = req.body;
    if (stock === undefined) {
      return res.status(400).json({ message: '请提供库存数量' });
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { stock: parseInt(stock) },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ message: '产品不存在' });
    }

    res.json({ message: '库存调整成功', product });
  } catch (error) {
    res.status(500).json({ message: '库存调整失败', error: error.message });
  }
});

// 导出产品数据
router.get('/export', auth, async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    
    const headers = [
      { key: 'name', label: '产品名称' },
      { key: 'code', label: '产品编码' },
      { key: 'category', label: '类别' },
      { key: 'unit', label: '单位' },
      { key: 'price', label: '价格' },
      { key: 'cost', label: '成本' },
      { key: 'stock', label: '库存' },
      { key: 'description', label: '描述' },
      { key: 'status', label: '状态' },
      { key: 'salesCount', label: '销售数量' },
      { key: 'createdAt', label: '创建时间' }
    ];
    
    const excelBuffer = exportToExcel(products, headers, '产品数据');
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=产品数据_${new Date().toISOString().split('T')[0]}.xlsx`);
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导出失败', error: error.message });
  }
});

// 下载产品导入模板
router.get('/import/template', auth, async (req, res) => {
  try {
    const headers = [
      { key: 'name', label: '产品名称' },
      { key: 'code', label: '产品编码' },
      { key: 'category', label: '类别' },
      { key: 'unit', label: '单位' },
      { key: 'price', label: '价格' },
      { key: 'cost', label: '成本' },
      { key: 'stock', label: '库存' },
      { key: 'description', label: '描述' },
      { key: 'status', label: '状态' }
    ];

    const excelBuffer = exportToExcel([], headers, '产品导入模板');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=产品导入模板.xlsx');
    res.send(excelBuffer);
  } catch (error) {
    res.status(500).json({ message: '导入模板生成失败', error: error.message });
  }
});

// 导入产品数据
router.post('/import', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: '请上传文件' });
    }
    
    const headers = [
      { key: 'name', label: '产品名称' },
      { key: 'code', label: '产品编码' },
      { key: 'category', label: '类别' },
      { key: 'unit', label: '单位' },
      { key: 'price', label: '价格' },
      { key: 'cost', label: '成本' },
      { key: 'stock', label: '库存' },
      { key: 'description', label: '描述' },
      { key: 'status', label: '状态' }
    ];
    
    const importedData = importFromExcel(req.file.buffer, headers, {
      skipFirstRow: true,
      validate: (item, rowIndex) => {
        return validateRequiredFields(item, ['name', 'code', 'price']);
      }
    });
    
    const results = {
      success: [],
      failed: [],
      total: importedData.length
    };
    
    for (const item of importedData) {
      try {
        // 转换数据类型
        if (item.price) item.price = parseFloat(item.price) || 0;
        if (item.cost) item.cost = parseFloat(item.cost) || 0;
        if (item.stock) item.stock = parseInt(item.stock) || 0;
        
        // 检查产品编码是否已存在
        const existing = await Product.findOne({ code: item.code });
        if (existing) {
          results.failed.push({
            row: item._rowIndex || '未知',
            data: item,
            error: '产品编码已存在'
          });
          continue;
        }
        
        const product = new Product(item);
        await product.save();
        results.success.push(product);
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

module.exports = router;

