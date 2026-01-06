const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  company: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: true
  },
  industry: {
    type: String,
    enum: ['汽车制造', '新能源汽车', '汽车零部件', '汽车维修', '汽车销售', '汽车改装'],
    default: '汽车制造'
  },
  address: {
    province: String,
    city: String,
    district: String,
    detail: String
  },
  customerType: {
    type: String,
    enum: ['潜在客户', '新客户', '活跃客户', '休眠客户', '流失客户'],
    default: '潜在客户'
  },
  customerValue: {
    type: String,
    enum: ['高价值', '中价值', '低价值'],
    default: '中价值'
  },
  totalOrders: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    default: 0
  },
  lastOrderDate: Date,
  tags: [String],
  notes: String,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

customerSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Customer', customerSchema);

