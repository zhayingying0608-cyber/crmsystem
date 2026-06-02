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
    required: true,
    default: 0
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
  salesPersonName: String,
  notes: String,
  // 汽车销售相关字段
  vehicleInfo: {
    manufacturer: String,        // 制造商 (Manufacturer)
    model: String,               // 车型 (Model)
    modelType: String,           // 车型类型 (Model Type: Sedan, Hatchback, Jeep等)
    year: Number,                // 年份 (Year)
    miles: String,               // 里程数 (Miles) - 原始字符串格式
    milesNumber: Number,          // 里程数（数字格式，用于排序和筛选）
    fuelTank: String,            // 油箱容量 (Fuel tank) - 原始字符串格式
    fuelTankCapacity: Number,    // 油箱容量（升，数字格式）
    color: String,               // 颜色 (Color)
    gearBox: String,             // 变速箱类型 (Gear box)
    fuelType: String,            // 燃料类型 (Fuel type)
    airbags: Number,             // 安全气囊数量 (Airbags)
    cylinders: Number,           // 气缸数 (Cylinders)
    owner: Number,               // 车主数量 (Owner)
    services: Number,            // 服务次数 (Services)
    // 计算字段
    vehicleAge: Number,          // 车辆年龄（年）
    priceRange: String,          // 价格范围分类（低/中/高）
    condition: String,           // 车辆状况（Excellent/Good/Fair/Poor）
    averageMilesPerYear: Number, // 年均里程数
    isNewVehicle: Boolean,        // 是否新车（年龄<3年）
    isHighMileage: Boolean       // 是否高里程（>150000 miles）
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

// 计算小计
orderSchema.pre('save', function (next) {
  this.products.forEach(product => {
    product.subtotal = product.quantity * product.unitPrice;
  });
  this.totalAmount = this.products.reduce((sum, product) => sum + product.subtotal, 0);
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Order', orderSchema);
