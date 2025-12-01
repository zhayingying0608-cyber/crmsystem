const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema({
  opportunityNumber: {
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
  description: String,
  expectedAmount: {
    type: Number,
    required: true,
    min: 0
  },
  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
  },
  stage: {
    type: String,
    enum: ['初步接触', '需求分析', '方案报价', '商务谈判', '合同签署', '已成交', '已丢失'],
    default: '初步接触'
  },
  expectedCloseDate: Date,
  source: {
    type: String,
    enum: ['电话咨询', '网络推广', '客户推荐', '展会', '合作伙伴', '其他'],
    default: '其他'
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedToName: String,
  competitors: [String],
  winReason: String,
  loseReason: String,
  nextStep: String,
  nextStepDate: Date,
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

opportunitySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Opportunity', opportunitySchema);

