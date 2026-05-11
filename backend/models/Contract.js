const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema({
  contractNumber: {
    type: String,
    required: true,
    unique: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  customerName: String,
  title: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['销售合同', '服务合同', '框架合同', '其他'],
    default: '销售合同'
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['草稿', '待审核', '已签署', '执行中', '已完成', '已终止'],
    default: '草稿'
  },
  paymentTerms: {
    type: String,
    enum: ['预付款', '货到付款', '分期付款', '月结', '其他']
  },
  paymentSchedule: [{
    amount: Number,
    dueDate: Date,
    status: {
      type: String,
      enum: ['待付款', '已付款', '逾期'],
      default: '待付款'
    }
  }],
  salesPersonName: String,
  signedDate: Date,
  signedBy: String,
  notes: String,
  attachments: [String],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

contractSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Contract', contractSchema);

