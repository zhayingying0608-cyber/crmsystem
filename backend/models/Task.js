const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: String,
  type: {
    type: String,
    enum: ['客户跟进', '合同处理', '订单处理', '产品开发', '会议', '其他'],
    default: '其他'
  },
  priority: {
    type: String,
    enum: ['低', '中', '高', '紧急'],
    default: '中'
  },
  status: {
    type: String,
    enum: ['待处理', '进行中', '已完成', '已取消'],
    default: '待处理'
  },
  dueDate: Date,
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  assignedToName: String,
  relatedTo: {
    type: {
      type: String,
      enum: ['客户', '订单', '合同', '销售机会', '产品', null]
    },
    id: {
      type: mongoose.Schema.Types.ObjectId
    },
    name: String
  },
  reminder: {
    enabled: Boolean,
    date: Date
  },
  completedAt: Date,
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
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

taskSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  if (this.status === '已完成' && !this.completedAt) {
    this.completedAt = Date.now();
  }
  next();
});

module.exports = mongoose.model('Task', taskSchema);

