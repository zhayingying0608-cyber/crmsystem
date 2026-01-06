const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  category: {
    type: String,
    enum: ['发动机系统', '传动系统', '制动系统', '悬挂系统', '电气系统', '滤清系统', '车身附件', '冷却系统', '排气系统'],
    default: '发动机系统'
  },
  unit: {
    type: String,
    default: '件'
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  cost: {
    type: Number,
    min: 0
  },
  stock: {
    type: Number,
    default: 0,
    min: 0
  },
  description: String,
  specifications: {
    type: Map,
    of: String
  },
  status: {
    type: String,
    enum: ['在售', '停产', '开发中'],
    default: '在售'
  },
  salesCount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

productSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Product', productSchema);

