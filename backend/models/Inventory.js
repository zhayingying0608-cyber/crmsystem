const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: String,
  productCode: String,
  type: {
    type: String,
    enum: ['入库', '出库', '调整', '盘点'],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  beforeStock: {
    type: Number,
    required: true
  },
  afterStock: {
    type: Number,
    required: true
  },
  unit: {
    type: String,
    default: '件'
  },
  reason: {
    type: String,
    enum: ['采购入库', '销售出库', '退货入库', '退货出库', '损耗', '盘点差异', '其他'],
    default: '其他'
  },
  relatedOrderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  relatedOrderNumber: String,
  operator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  operatorName: String,
  notes: String,
  unitCost: {
    type: Number,
    min: 0
  },
  totalCost: {
    type: Number,
    min: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// 索引
inventorySchema.index({ productId: 1, createdAt: -1 });
inventorySchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Inventory', inventorySchema);

