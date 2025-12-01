const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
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
  products: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product'
    },
    productName: String,
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    unitPrice: {
      type: Number,
      required: true
    },
    subtotal: Number
  }],
  totalAmount: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['待确认', '生产中', '已发货', '已完成', '已取消'],
    default: '待确认'
  },
  orderDate: {
    type: Date,
    default: Date.now
  },
  deliveryDate: Date,
  paymentStatus: {
    type: String,
    enum: ['未付款', '部分付款', '已付款'],
    default: '未付款'
  },
  paymentMethod: {
    type: String,
    enum: ['现金', '银行转账', '信用证', '其他']
  },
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

// 计算小计
orderSchema.pre('save', function(next) {
  this.products.forEach(product => {
    product.subtotal = product.quantity * product.unitPrice;
  });
  this.totalAmount = this.products.reduce((sum, product) => sum + product.subtotal, 0);
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Order', orderSchema);

