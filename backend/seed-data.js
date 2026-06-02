const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
const Order = require('./models/Order');
const Contract = require('./models/Contract');
const Opportunity = require('./models/Opportunity');
const Task = require('./models/Task');
const User = require('./models/User');
const Inventory = require('./models/Inventory');
const Contact = require('./models/Contact');
const FollowUp = require('./models/FollowUp');
const Payment = require('./models/Payment');
const Invoice = require('./models/Invoice');
const Department = require('./models/Department');
const Role = require('./models/Role');
const Employee = require('./models/Employee');
const Approval = require('./models/Approval');

dotenv.config();

const DEMO_PASSWORD = 'password123';

const demoUsers = [
  {
    username: 'admin',
    email: 'admin@test.com',
    password: DEMO_PASSWORD,
    name: '系统管理员',
    role: 'admin'
  },
  {
    username: 'manager.demo',
    email: 'manager@test.com',
    password: DEMO_PASSWORD,
    name: '销售经理',
    role: 'manager'
  },
  {
    username: 'sales.demo',
    email: 'sales@test.com',
    password: DEMO_PASSWORD,
    name: '销售代表',
    role: 'sales'
  },
  {
    username: 'finance.demo',
    email: 'finance@test.com',
    password: DEMO_PASSWORD,
    name: '财务专员',
    role: 'analyst'
  }
];

// 虚拟数据生成器
const generateCustomers = () => {
  const companies = [
    '一汽大众汽车有限公司', '上海通用汽车有限公司', '广州本田汽车有限公司',
    '东风日产汽车有限公司', '长安福特汽车有限公司', '北京奔驰汽车有限公司',
    '华晨宝马汽车有限公司', '吉利汽车控股有限公司', '比亚迪汽车工业有限公司',
    '长城汽车股份有限公司', '奇瑞汽车股份有限公司', '上汽大众汽车有限公司',
    '广汽丰田汽车有限公司', '东风本田汽车有限公司', '北京现代汽车有限公司',
    '江淮汽车集团股份有限公司', '长安汽车股份有限公司', '蔚来汽车科技有限公司',
    '小鹏汽车科技有限公司', '理想汽车制造有限公司'
  ];

  const names = [
    '张伟', '王芳', '李娜', '刘强', '陈静', '杨洋', '赵敏', '黄磊',
    '周杰', '吴秀', '徐明', '朱丽', '马超', '胡军', '林峰', '何静',
    '罗刚', '高强', '梁伟', '郑华'
  ];

  const industries = ['汽车制造', '新能源汽车', '汽车零部件', '汽车维修', '汽车销售', '汽车改装'];
  const customerTypes = ['潜在客户', '新客户', '活跃客户', '休眠客户', '流失客户'];
  const customerValues = ['高价值', '中价值', '低价值'];
  const provinces = ['北京', '上海', '广东', '江苏', '浙江', '山东', '四川', '湖北'];
  const cities = {
    '北京': ['朝阳区', '海淀区', '丰台区'],
    '上海': ['浦东新区', '黄浦区', '徐汇区'],
    '广东': ['深圳', '广州', '东莞'],
    '江苏': ['苏州', '南京', '无锡'],
    '浙江': ['杭州', '宁波', '温州'],
    '山东': ['青岛', '济南', '烟台'],
    '四川': ['成都', '绵阳', '德阳'],
    '湖北': ['武汉', '襄阳', '宜昌']
  };

  return companies.map((company, index) => {
    const province = provinces[index % provinces.length];
    const cityList = cities[province];
    const city = cityList[index % cityList.length];

    return {
      name: names[index % names.length],
      company: company,
      email: `contact${index + 1}@${company.replace(/有限公司|股份公司|公司|厂/g, '').toLowerCase()}.com`,
      phone: `1${3 + (index % 7)}${String(Math.floor(Math.random() * 100000000)).padStart(9, '0')}`,
      industry: industries[index % industries.length],
      address: {
        province: province,
        city: city,
        district: `${city}区`,
        detail: `工业园${index + 1}号`
      },
      customerType: customerTypes[Math.floor(Math.random() * customerTypes.length)],
      customerValue: customerValues[Math.floor(Math.random() * customerValues.length)],
      totalOrders: Math.floor(Math.random() * 50),
      totalAmount: Math.floor(Math.random() * 10000000) + 100000,
      lastOrderDate: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
      tags: ['战略合作伙伴', 'OEM供应商', '长期合作'].slice(0, Math.floor(Math.random() * 2) + 1),
      notes: `与${company}建立了稳定的汽车零部件供应关系，主要供应发动机、传动系统等核心零部件，质量标准严格，交付及时。`
    };
  });
};

const generateProducts = () => {
  const productNames = [
    '发动机活塞总成', '曲轴', '凸轮轴', '连杆', '气缸盖', '气门',
    '变速箱齿轮组', '离合器片', '离合器压盘', '传动轴', '万向节', '差速器总成',
    '刹车片', '刹车盘', '制动总泵', '制动分泵', 'ABS泵', '刹车油管',
    '减震器', '螺旋弹簧', '控制臂', '球头', '稳定杆', '悬挂支架',
    '火花塞', '点火线圈', '氧传感器', '节气门', '喷油嘴', '空气流量计',
    '机油滤清器', '空气滤清器', '燃油滤清器', '空调滤清器', '水泵', '发电机',
    '起动机', '电瓶', '保险丝盒', '继电器', '前大灯总成', '尾灯总成',
    '雨刮器', '后视镜', '车门把手', '车窗升降器', '座椅调节器', '安全带',
    '散热器', '冷凝器', '膨胀阀', '压缩机', '风扇', '水箱',
    '排气管', '三元催化器', '消声器', '涡轮增压器', '中冷器', '进气歧管'
  ];

  const categories = ['发动机系统', '传动系统', '制动系统', '悬挂系统', '电气系统', '滤清系统', '车身附件', '冷却系统', '排气系统'];
  const units = ['件', '套', '个', '对', '组'];
  const statuses = ['在售', '停产', '开发中'];

  // 为不同类型的零件定义材质
  const materials = {
    '发动机系统': ['铝合金', '铸铁', '高强度钢', '合金钢'],
    '传动系统': ['合金钢', '高强度钢', '碳钢'],
    '制动系统': ['陶瓷复合材料', '铸铁', '铝合金', '钢材'],
    '悬挂系统': ['弹簧钢', '铝合金', '高强度钢'],
    '电气系统': ['铜', '塑料', '陶瓷', '合金'],
    '滤清系统': ['滤纸', '无纺布', '金属网'],
    '车身附件': ['塑料', 'ABS', '钢材', '铝合金'],
    '冷却系统': ['铝合金', '塑料', '橡胶'],
    '排气系统': ['不锈钢', '铸铁', '陶瓷']
  };

  return productNames.map((name, index) => {
    const category = categories[index % categories.length];
    const basePrice = Math.floor(Math.random() * 8000) + 200;
    const cost = Math.floor(basePrice * (0.5 + Math.random() * 0.25));
    const material = materials[category][Math.floor(Math.random() * materials[category].length)];

    return {
      name: name,
      code: `AUTO${String(index + 1).padStart(4, '0')}`,
      category: category,
      unit: units[index % units.length],
      price: basePrice,
      cost: cost,
      stock: Math.floor(Math.random() * 800) + 50,
      description: `${name}适用于多种车型，符合国际质量标准，广泛应用于汽车制造和售后维修市场。`,
      specifications: new Map([
        ['适用车型', ['大众', '丰田', '本田', '奥迪', '宝马'][Math.floor(Math.random() * 5)]],
        ['材质', material],
        ['质保期', ['1年', '2年', '3年'][Math.floor(Math.random() * 3)]],
        ['产地', ['国产', '进口', '合资'][Math.floor(Math.random() * 3)]]
      ]),
      status: statuses[Math.floor(Math.random() * statuses.length)],
      salesCount: Math.floor(Math.random() * 800) + 50
    };
  });
};

const generateOrders = (customers, products) => {
  const orders = [];
  const statuses = ['待确认', '生产中', '已发货', '已完成', '已取消'];
  const paymentStatuses = ['未付款', '部分付款', '已付款'];
  const paymentMethods = ['现金', '银行转账', '信用证', '其他'];
  const salesPersonNames = ['系统管理员', '张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十', '郑十一', '王十二'];

  for (let i = 0; i < 50; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const productCount = Math.floor(Math.random() * 5) + 1;
    const orderProducts = [];

    for (let j = 0; j < productCount; j++) {
      const product = products[Math.floor(Math.random() * products.length)];
      const quantity = Math.floor(Math.random() * 100) + 1;
      orderProducts.push({
        productId: product._id,
        productName: product.name,
        quantity: quantity,
        unitPrice: product.price
      });
    }

    const totalAmount = orderProducts.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0);
    const orderDate = new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000);
    const deliveryDate = new Date(orderDate.getTime() + (Math.random() * 60 + 7) * 24 * 60 * 60 * 1000);

    orders.push({
      orderNumber: `ORD${new Date().getFullYear()}${String(i + 1).padStart(6, '0')}`,
      customerId: customer._id,
      customerName: customer.company,
      products: orderProducts,
      totalAmount: totalAmount,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      orderDate: orderDate,
      deliveryDate: deliveryDate,
      paymentStatus: paymentStatuses[Math.floor(Math.random() * paymentStatuses.length)],
      paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
      salesPersonName: salesPersonNames[Math.floor(Math.random() * salesPersonNames.length)],
      notes: `订单备注：请按时交付，注意产品质量。`
    });
  }

  return orders;
};

const generateContracts = (customers) => {
  const contracts = [];
  const types = ['销售合同', '服务合同', '框架合同', '其他'];
  const statuses = ['草稿', '待审核', '已签署', '执行中', '已完成', '已终止'];
  const paymentTerms = ['预付款', '货到付款', '分期付款', '月结', '其他'];
  const salesPersonNames = ['系统管理员', '张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十', '郑十一', '王十二'];

  for (let i = 0; i < 30; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const startDate = new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000);
    const endDate = new Date(startDate.getTime() + (Math.random() * 365 + 30) * 24 * 60 * 60 * 1000);
    const amount = Math.floor(Math.random() * 5000000) + 100000;

    contracts.push({
      contractNumber: `CTR${new Date().getFullYear()}${String(i + 1).padStart(6, '0')}`,
      customerId: customer._id,
      customerName: customer.company,
      title: `${customer.company}${types[Math.floor(Math.random() * types.length)]}`,
      type: types[Math.floor(Math.random() * types.length)],
      amount: amount,
      startDate: startDate,
      endDate: endDate,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      paymentTerms: paymentTerms[Math.floor(Math.random() * paymentTerms.length)],
      paymentSchedule: [
        {
          amount: amount * 0.3,
          dueDate: new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000),
          status: '已付款'
        },
        {
          amount: amount * 0.4,
          dueDate: new Date(startDate.getTime() + 90 * 24 * 60 * 60 * 1000),
          status: '待付款'
        },
        {
          amount: amount * 0.3,
          dueDate: new Date(startDate.getTime() + 180 * 24 * 60 * 60 * 1000),
          status: '待付款'
        }
      ],
      salesPersonName: salesPersonNames[Math.floor(Math.random() * salesPersonNames.length)],
      signedDate: startDate,
      signedBy: '张经理',
      notes: `与${customer.company}签署的合同，双方约定严格按照合同条款执行。`
    });
  }

  return contracts;
};

const generateOpportunities = (customers, users) => {
  const opportunities = [];
  const stages = ['初步接触', '需求分析', '方案报价', '商务谈判', '合同签署', '已成交', '已丢失'];
  const sources = ['电话咨询', '网络推广', '客户推荐', '展会', '合作伙伴', '其他'];

  for (let i = 0; i < 40; i++) {
    const customer = customers[Math.floor(Math.random() * customers.length)];
    const user = users.length > 0 ? users[Math.floor(Math.random() * users.length)] : null;
    const expectedAmount = Math.floor(Math.random() * 3000000) + 50000;
    const probability = Math.floor(Math.random() * 100);
    const expectedCloseDate = new Date(Date.now() + (Math.random() * 180 + 30) * 24 * 60 * 60 * 1000);

    opportunities.push({
      opportunityNumber: `OPP${new Date().getFullYear()}${String(i + 1).padStart(6, '0')}`,
      customerId: customer._id,
      customerName: customer.company,
      title: `${customer.company}采购项目`,
      description: `与${customer.company}洽谈的采购项目，预计采购金额${expectedAmount.toLocaleString()}元。`,
      expectedAmount: expectedAmount,
      probability: probability,
      stage: stages[Math.floor(Math.random() * stages.length)],
      expectedCloseDate: expectedCloseDate,
      source: sources[Math.floor(Math.random() * sources.length)],
      assignedTo: user ? user._id : null,
      assignedToName: user ? user.name || user.username : null,
      competitors: ['竞争对手A', '竞争对手B'].slice(0, Math.floor(Math.random() * 2)),
      nextStep: '准备详细方案',
      nextStepDate: new Date(Date.now() + (Math.random() * 30 + 7) * 24 * 60 * 60 * 1000),
      tags: ['重要', '高价值'].slice(0, Math.floor(Math.random() * 2) + 1),
      notes: `需要重点关注此销售机会，定期跟进客户需求。`
    });
  }

  return opportunities;
};

const generateTasks = (users, customers, orders, contracts, opportunities) => {
  const tasks = [];
  const types = ['客户跟进', '合同处理', '订单处理', '产品开发', '会议', '其他'];
  const priorities = ['低', '中', '高', '紧急'];
  const statuses = ['待处理', '进行中', '已完成', '已取消'];

  for (let i = 0; i < 60; i++) {
    const user = users.length > 0 ? users[Math.floor(Math.random() * users.length)] : null;
    const taskType = types[Math.floor(Math.random() * types.length)];
    let relatedTo = null;

    if (taskType === '客户跟进' && customers.length > 0) {
      const customer = customers[Math.floor(Math.random() * customers.length)];
      relatedTo = { type: '客户', id: customer._id, name: customer.company };
    } else if (taskType === '订单处理' && orders.length > 0) {
      const order = orders[Math.floor(Math.random() * orders.length)];
      relatedTo = { type: '订单', id: order._id, name: order.orderNumber };
    } else if (taskType === '合同处理' && contracts.length > 0) {
      const contract = contracts[Math.floor(Math.random() * contracts.length)];
      relatedTo = { type: '合同', id: contract._id, name: contract.contractNumber };
    } else if (opportunities.length > 0) {
      const opportunity = opportunities[Math.floor(Math.random() * opportunities.length)];
      relatedTo = { type: '销售机会', id: opportunity._id, name: opportunity.title };
    }

    const dueDate = new Date(Date.now() + (Math.random() * 30 + 1) * 24 * 60 * 60 * 1000);

    tasks.push({
      title: `${taskType}任务${i + 1}`,
      description: `需要完成${taskType}相关的工作任务。`,
      type: taskType,
      priority: priorities[Math.floor(Math.random() * priorities.length)],
      status: statuses[Math.floor(Math.random() * statuses.length)],
      dueDate: dueDate,
      assignedTo: user ? user._id : null,
      assignedToName: user ? user.name || user.username : null,
      relatedTo: relatedTo,
      reminder: {
        enabled: Math.random() > 0.5,
        date: new Date(dueDate.getTime() - 24 * 60 * 60 * 1000)
      },
      tags: ['重要', '紧急'].slice(0, Math.floor(Math.random() * 2)),
      notes: `任务备注：请按时完成。`
    });
  }

  return tasks;
};

const generateInventories = (products, users, orders) => {
  const inventories = [];
  const types = ['入库', '出库', '调整', '盘点'];
  const reasons = {
    '入库': ['采购入库', '退货入库', '其他'],
    '出库': ['销售出库', '退货出库', '损耗', '其他'],
    '调整': ['盘点差异', '其他'],
    '盘点': ['盘点差异']
  };

  // 为每个产品生成一些库存记录
  for (const product of products) {
    let currentStock = 0; // 跟踪当前库存

    // 生成初始入库记录
    for (let i = 0; i < 3; i++) {
      const type = '入库';
      const quantity = Math.floor(Math.random() * 500) + 100;
      const beforeStock = currentStock;
      currentStock = beforeStock + quantity;
      const unitCost = product.cost || Math.floor(product.price * 0.6);
      const totalCost = unitCost * quantity;

      const inventory = {
        productId: product._id,
        productName: product.name,
        productCode: product.code,
        type: type,
        quantity: quantity,
        beforeStock: beforeStock,
        afterStock: currentStock,
        unit: product.unit,
        reason: reasons[type][Math.floor(Math.random() * reasons[type].length)],
        operator: users.length > 0 ? users[Math.floor(Math.random() * users.length)]._id : null,
        operatorName: users.length > 0 ? (users[Math.floor(Math.random() * users.length)].name || users[Math.floor(Math.random() * users.length)].username) : '系统管理员',
        notes: `初始${reasons[type][0]}，批量${quantity}${product.unit}`,
        unitCost: unitCost,
        totalCost: totalCost,
        createdAt: new Date(Date.now() - (Math.random() * 180 + 30) * 24 * 60 * 60 * 1000)
      };

      inventories.push(inventory);
    }

    // 生成一些出库记录
    for (let i = 0; i < Math.floor(Math.random() * 5) + 2; i++) {
      if (currentStock <= 0) break; // 如果库存为0，不再出库

      const type = '出库';
      const maxQuantity = Math.min(currentStock, Math.floor(currentStock * 0.3) + 10);
      const quantity = Math.floor(Math.random() * maxQuantity) + 5;
      const beforeStock = currentStock;
      currentStock = Math.max(0, beforeStock - quantity);

      const order = orders.length > 0 ? orders[Math.floor(Math.random() * orders.length)] : null;
      const unitCost = product.cost || Math.floor(product.price * 0.6);
      const totalCost = unitCost * quantity;

      const inventory = {
        productId: product._id,
        productName: product.name,
        productCode: product.code,
        type: type,
        quantity: quantity,
        beforeStock: beforeStock,
        afterStock: currentStock,
        unit: product.unit,
        reason: reasons[type][Math.floor(Math.random() * reasons[type].length)],
        relatedOrderId: order && Math.random() > 0.3 ? order._id : null,
        relatedOrderNumber: order && Math.random() > 0.3 ? order.orderNumber : null,
        operator: users.length > 0 ? users[Math.floor(Math.random() * users.length)]._id : null,
        operatorName: users.length > 0 ? (users[Math.floor(Math.random() * users.length)].name || users[Math.floor(Math.random() * users.length)].username) : '系统管理员',
        notes: `${reasons[type][0]}，数量${quantity}${product.unit}`,
        unitCost: unitCost,
        totalCost: totalCost,
        createdAt: new Date(Date.now() - (Math.random() * 150 + 20) * 24 * 60 * 60 * 1000)
      };

      inventories.push(inventory);
    }

    // 偶尔生成一些调整或盘点记录
    if (Math.random() > 0.5) {
      const type = Math.random() > 0.5 ? '调整' : '盘点';
      const quantity = type === '盘点'
        ? Math.floor(currentStock * (0.9 + Math.random() * 0.2)) // 盘点时设置为接近当前库存的值
        : Math.floor((Math.random() - 0.5) * 50); // 调整时可能是正数或负数

      const beforeStock = currentStock;
      let afterStock;

      if (type === '盘点') {
        afterStock = quantity;
        currentStock = afterStock;
      } else {
        afterStock = Math.max(0, beforeStock + quantity);
        currentStock = afterStock;
      }

      const unitCost = product.cost || Math.floor(product.price * 0.6);
      const difference = type === '盘点' ? (afterStock - beforeStock) : quantity;
      const absDifference = Math.abs(difference);
      const totalCost = unitCost * absDifference;

      const inventory = {
        productId: product._id,
        productName: product.name,
        productCode: product.code,
        type: type,
        quantity: absDifference,
        beforeStock: beforeStock,
        afterStock: afterStock,
        unit: product.unit,
        reason: reasons[type][Math.floor(Math.random() * reasons[type].length)],
        operator: users.length > 0 ? users[Math.floor(Math.random() * users.length)]._id : null,
        operatorName: users.length > 0 ? (users[Math.floor(Math.random() * users.length)].name || users[Math.floor(Math.random() * users.length)].username) : '系统管理员',
        notes: `${type === '盘点' ? '定期盘点，发现差异' : '库存调整'}`,
        unitCost: unitCost,
        totalCost: totalCost,
        createdAt: new Date(Date.now() - (Math.random() * 60 + 7) * 24 * 60 * 60 * 1000)
      };

      inventories.push(inventory);
    }

    // 更新产品的实际库存
    product.stock = currentStock;
  }

  return inventories;
};

// 主函数
const seedDatabase = async () => {
  try {
    // 连接数据库
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('数据库连接成功');

    // 清空现有数据（可选）
    console.log('正在清空现有数据...');
    await Customer.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
    await Contract.deleteMany({});
    await Opportunity.deleteMany({});
    await Task.deleteMany({});
    await Inventory.deleteMany({});
    await Contact.deleteMany({});
    await FollowUp.deleteMany({});
    await Payment.deleteMany({});
    await Invoice.deleteMany({});
    await Department.deleteMany({});
    await Role.deleteMany({});
    await Employee.deleteMany({});
    await Approval.deleteMany({});
    console.log('数据清空完成');

    console.log('正在生成演示账号...');
    await User.deleteMany({});
    const insertedUsers = [];
    for (const demoUser of demoUsers) {
      const user = new User(demoUser);
      await user.save();
      insertedUsers.push(user);
    }
    console.log(`已创建 ${insertedUsers.length} 个演示账号`);

    // 获取用户（如果存在）
    const users = insertedUsers;

    // 生成并插入数据
    console.log('正在生成客户数据...');
    const customers = await Customer.insertMany(generateCustomers());
    console.log(`已创建 ${customers.length} 个客户`);

    console.log('正在生成产品数据...');
    const products = await Product.insertMany(generateProducts());
    console.log(`已创建 ${products.length} 个产品`);

    console.log('正在生成订单数据...');
    const orders = await Order.insertMany(generateOrders(customers, products));
    console.log(`已创建 ${orders.length} 个订单`);

    console.log('正在生成合同数据...');
    const contracts = await Contract.insertMany(generateContracts(customers));
    console.log(`已创建 ${contracts.length} 个合同`);

    console.log('正在生成销售机会数据...');
    const opportunities = await Opportunity.insertMany(generateOpportunities(customers, users));
    console.log(`已创建 ${opportunities.length} 个销售机会`);

    console.log('正在生成任务数据...');
    const tasks = await Task.insertMany(generateTasks(users, customers, orders, contracts, opportunities));
    console.log(`已创建 ${tasks.length} 个任务`);

    console.log('正在生成库存数据...');
    const inventoryData = generateInventories(products, users, orders);
    const inventories = await Inventory.insertMany(inventoryData);
    console.log(`已创建 ${inventories.length} 条库存记录`);

    // 更新产品库存（根据库存记录计算实际库存）
    console.log('正在更新产品库存...');
    for (const product of products) {
      const productInventories = inventories.filter(inv =>
        inv.productId.toString() === product._id.toString()
      );

      if (productInventories.length > 0) {
        // 找到最新的库存记录，使用其 afterStock
        const latestInventory = productInventories.sort((a, b) =>
          new Date(b.createdAt) - new Date(a.createdAt)
        )[0];

        await Product.updateOne(
          { _id: product._id },
          { stock: latestInventory.afterStock }
        );
      }
    }
    console.log('产品库存更新完成');

    // 更新客户的订单统计
    console.log('正在更新客户统计信息...');
    for (const customer of customers) {
      const customerOrders = await Order.find({ customerId: customer._id });
      const totalOrders = customerOrders.length;
      const totalAmount = customerOrders.reduce((sum, order) => sum + order.totalAmount, 0);
      const lastOrderDate = customerOrders.length > 0
        ? customerOrders.sort((a, b) => b.orderDate - a.orderDate)[0].orderDate
        : null;

      await Customer.updateOne(
        { _id: customer._id },
        {
          totalOrders,
          totalAmount,
          lastOrderDate
        }
      );
    }
    console.log('客户统计信息更新完成');

    // 生成部门数据
    console.log('正在生成部门数据...');
    const departments = await Department.insertMany([
      { name: '销售部', code: 'SALES', level: 1, status: '正常', description: '负责产品销售和客户关系维护' },
      { name: '市场部', code: 'MARKET', level: 1, status: '正常', description: '负责市场推广和品牌建设' },
      { name: '技术部', code: 'TECH', level: 1, status: '正常', description: '负责技术研发和产品开发' },
      { name: '财务部', code: 'FINANCE', level: 1, status: '正常', description: '负责财务管理和资金运作' },
      { name: '人力资源部', code: 'HR', level: 1, status: '正常', description: '负责人力资源管理和招聘' },
      { name: '客服部', code: 'CS', level: 1, status: '正常', description: '负责客户服务和售后支持' }
    ]);
    console.log(`✅ 已创建 ${departments.length} 个部门`);

    // 生成角色数据
    console.log('正在生成角色数据...');
    const roles = await Role.insertMany([
      {
        name: '系统管理员',
        code: 'ADMIN',
        level: 1,
        status: '启用',
        isSystem: true,
        description: '拥有系统所有权限',
        permissions: [
          { module: 'customer', actions: ['view', 'create', 'edit', 'delete', 'export', 'import'] },
          { module: 'order', actions: ['view', 'create', 'edit', 'delete', 'export'] },
          { module: 'product', actions: ['view', 'create', 'edit', 'delete', 'export', 'import'] },
          { module: 'contract', actions: ['view', 'create', 'edit', 'delete'] },
          { module: 'employee', actions: ['view', 'create', 'edit', 'delete'] },
          { module: 'department', actions: ['view', 'create', 'edit', 'delete'] },
          { module: 'role', actions: ['view', 'create', 'edit', 'delete'] }
        ]
      },
      {
        name: '销售经理',
        code: 'SALES_MANAGER',
        level: 2,
        status: '启用',
        description: '销售团队管理者',
        permissions: [
          { module: 'customer', actions: ['view', 'create', 'edit', 'export'] },
          { module: 'order', actions: ['view', 'create', 'edit', 'export'] },
          { module: 'contract', actions: ['view', 'create', 'edit'] },
          { module: 'opportunity', actions: ['view', 'create', 'edit', 'delete'] }
        ]
      },
      {
        name: '销售员',
        code: 'SALES',
        level: 3,
        status: '启用',
        description: '普通销售人员',
        permissions: [
          { module: 'customer', actions: ['view', 'create', 'edit'] },
          { module: 'order', actions: ['view', 'create'] },
          { module: 'opportunity', actions: ['view', 'create', 'edit'] }
        ]
      },
      {
        name: '财务人员',
        code: 'FINANCE',
        level: 3,
        status: '启用',
        description: '财务管理人员',
        permissions: [
          { module: 'payment', actions: ['view', 'create', 'edit', 'export'] },
          { module: 'invoice', actions: ['view', 'create', 'edit', 'export'] },
          { module: 'order', actions: ['view'] }
        ]
      }
    ]);
    console.log(`✅ 已创建 ${roles.length} 个角色`);

    // 生成员工数据
    console.log('正在生成员工数据...');
    const employeeNames = ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十', '郑十一', '王十二'];
    const positions = ['经理', '主管', '专员', '助理'];
    const employees = [];

    // 首先创建管理员员工（与admin用户邮箱匹配）
    employees.push({
      employeeNumber: 'EMP20240000',
      name: '系统管理员',
      username: 'admin',
      email: 'admin@test.com',
      phone: '13800000000',
      departmentId: departments[0]._id,
      departmentName: departments[0].name,
      position: '总经理',
      roleId: roles[0]._id,
      roleName: roles[0].name,
      gender: '男',
      birthDate: new Date(1980, 0, 1),
      hireDate: new Date(2020, 0, 1),
      status: '在职'
    });

    employees.push({
      employeeNumber: 'EMP20240001',
      name: '销售经理',
      username: 'manager.demo',
      email: 'manager@test.com',
      phone: '13800000001',
      departmentId: departments[0]._id,
      departmentName: departments[0].name,
      position: '销售总监',
      roleId: roles[1]._id,
      roleName: roles[1].name,
      gender: '男',
      birthDate: new Date(1986, 4, 8),
      hireDate: new Date(2021, 0, 10),
      status: '在职'
    });

    employees.push({
      employeeNumber: 'EMP20240002',
      name: '销售代表',
      username: 'sales.demo',
      email: 'sales@test.com',
      phone: '13800000002',
      departmentId: departments[0]._id,
      departmentName: departments[0].name,
      position: '客户经理',
      roleId: roles[2]._id,
      roleName: roles[2].name,
      gender: '女',
      birthDate: new Date(1994, 6, 12),
      hireDate: new Date(2023, 2, 1),
      status: '在职'
    });

    employees.push({
      employeeNumber: 'EMP20240003',
      name: '财务专员',
      username: 'finance.demo',
      email: 'finance@test.com',
      phone: '13800000003',
      departmentId: departments[3]._id,
      departmentName: departments[3].name,
      position: '财务专员',
      roleId: roles[3]._id,
      roleName: roles[3].name,
      gender: '女',
      birthDate: new Date(1991, 2, 19),
      hireDate: new Date(2022, 5, 1),
      status: '在职'
    });

    for (let i = 0; i < 12; i++) {
      const dept = departments[i % departments.length];
      const role = roles[Math.min(i % 3 + 1, roles.length - 1)];
      const name = employeeNames[i % employeeNames.length] + (i > 9 ? i : '');

      employees.push({
        employeeNumber: `EMP2024${String(i + 1).padStart(4, '0')}`,
        name: name,
        username: `user${i + 1}`,
        email: `user${i + 1}@company.com`,
        phone: `138${String(10000000 + i).slice(0, 8)}`,
        departmentId: dept._id,
        departmentName: dept.name,
        position: positions[i % positions.length],
        roleId: role._id,
        roleName: role.name,
        gender: i % 3 === 0 ? '女' : '男',
        birthDate: new Date(1985 + (i % 15), i % 12, (i % 28) + 1),
        hireDate: new Date(2020 + (i % 4), i % 12, (i % 28) + 1),
        status: i % 10 === 0 ? '休假' : '在职'
      });
    }

    const insertedEmployees = await Employee.insertMany(employees);
    console.log(`✅ 已创建 ${insertedEmployees.length} 名员工`);

    for (const user of insertedUsers) {
      const employee = insertedEmployees.find(item => item.email === user.email);
      if (!employee) {
        continue;
      }
      user.employeeId = employee._id;
      user.name = employee.name;
      user.department = employee.departmentName;
      await user.save();
    }

    // 更新部门员工数量
    for (const dept of departments) {
      const count = await Employee.countDocuments({ departmentId: dept._id });
      await Department.updateOne({ _id: dept._id }, { employeeCount: count });
    }

    // 生成联系人数据
    console.log('正在生成联系人数据...');
    const contacts = [];
    const contactNames = ['张经理', '李总监', '王主管', '赵专员', '钱助理'];
    const positions2 = ['总经理', '采购经理', '技术总监', '市场主管', '销售经理'];

    for (let i = 0; i < Math.min(30, customers.length * 2); i++) {
      const customer = customers[i % customers.length];
      contacts.push({
        customerId: customer._id,
        customerName: customer.company,
        name: contactNames[i % contactNames.length] + (i > 4 ? i : ''),
        position: positions2[i % positions2.length],
        phone: `139${String(10000000 + i).slice(0, 8)}`,
        email: `contact${i + 1}@${customer.company.replace(/[^a-zA-Z]/g, '').toLowerCase()}.com`,
        isPrimary: i % 2 === 0,
        wechat: `wx${i + 1}`,
        notes: i % 3 === 0 ? '重要联系人' : ''
      });
    }

    const insertedContacts = await Contact.insertMany(contacts);
    console.log(`✅ 已创建 ${insertedContacts.length} 个联系人`);

    // 生成跟进记录
    console.log('正在生成跟进记录数据...');
    const followUps = [];
    const followUpTypes = ['电话', '邮件', '拜访', '会议'];
    const followUpStatus = ['已完成', '进行中'];
    const followUpResults = ['成功', '失败', '待定'];

    for (let i = 0; i < 40; i++) {
      const customer = customers[i % customers.length];
      const contact = insertedContacts.find(c => c.customerId.toString() === customer._id.toString());
      const employee = insertedEmployees[i % insertedEmployees.length];

      followUps.push({
        customerId: customer._id,
        customerName: customer.company,
        contactId: contact ? contact._id : null,
        contactName: contact ? contact.name : '',
        type: followUpTypes[i % followUpTypes.length],
        subject: `跟进${customer.company}`,
        content: `与客户进行了${followUpTypes[i % followUpTypes.length]}沟通，讨论了合作事宜`,
        followUpDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        nextFollowUpDate: new Date(Date.now() + Math.random() * 15 * 24 * 60 * 60 * 1000),
        status: followUpStatus[i % followUpStatus.length],
        result: followUpResults[i % followUpResults.length],
        userId: employee._id,
        userName: employee.name
      });
    }

    const insertedFollowUps = await FollowUp.insertMany(followUps);
    console.log(`✅ 已创建 ${insertedFollowUps.length} 条跟进记录`);

    // 生成回款记录
    console.log('正在生成回款记录数据...');
    const payments = [];
    const paymentMethods = ['银行转账', '现金', '支票', '支付宝', '微信支付'];
    const paymentStatus = ['已确认', '已完成', '待确认'];

    for (let i = 0; i < Math.min(25, orders.length); i++) {
      const order = orders[i];
      const customer = customers.find(c => c._id.toString() === order.customerId.toString());

      payments.push({
        paymentNumber: `PAY202412${String(i + 1).padStart(4, '0')}`,
        orderId: order._id,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        customerName: customer ? customer.company : '',
        amount: order.totalAmount * (0.3 + Math.random() * 0.7),
        paymentDate: new Date(Date.now() - Math.random() * 20 * 24 * 60 * 60 * 1000),
        paymentMethod: paymentMethods[i % paymentMethods.length],
        status: paymentStatus[i % paymentStatus.length],
        transactionNumber: `TXN${Date.now()}${i}`,
        notes: i % 3 === 0 ? '首付款' : i % 3 === 1 ? '尾款' : '分期付款'
      });
    }

    const insertedPayments = await Payment.insertMany(payments);
    console.log(`✅ 已创建 ${insertedPayments.length} 条回款记录`);

    // 生成发票记录
    console.log('正在生成发票记录数据...');
    const invoices = [];
    const invoiceTypes = ['增值税专用发票', '增值税普通发票', '电子发票'];
    const invoiceStatus = ['已开具', '已发送', '待开具'];

    for (let i = 0; i < Math.min(20, orders.length); i++) {
      const order = orders[i];
      const customer = customers.find(c => c._id.toString() === order.customerId.toString());
      const taxRate = 0.13;
      const amount = order.totalAmount;
      const taxAmount = amount * taxRate;

      invoices.push({
        invoiceNumber: `INV202412${String(i + 1).padStart(4, '0')}`,
        orderId: order._id,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        customerName: customer ? customer.company : '',
        type: invoiceTypes[i % invoiceTypes.length],
        amount: amount,
        taxRate: taxRate,
        taxAmount: taxAmount,
        totalAmount: amount + taxAmount,
        issueDate: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000),
        status: invoiceStatus[i % invoiceStatus.length],
        buyerInfo: {
          name: customer ? customer.company : '',
          taxNumber: `91${String(100000000000000 + i).slice(0, 15)}`,
          address: customer ? `${customer.address.province}${customer.address.city}` : '',
          phone: customer ? customer.phone : '',
          bank: '中国工商银行',
          account: `6222${String(1000000000000 + i).slice(0, 15)}`
        },
        sellerInfo: {
          name: '汽车零部件销售有限公司',
          taxNumber: '911234567890123456',
          address: '北京市朝阳区',
          phone: '010-12345678',
          bank: '中国银行',
          account: '1234567890123456789'
        }
      });
    }

    const insertedInvoices = await Invoice.insertMany(invoices);
    console.log(`✅ 已创建 ${insertedInvoices.length} 条发票记录`);

    // 生成审批数据
    console.log('正在生成审批数据...');
    const approvals = [];
    const approvalTypes = ['人事', '考勤', '财务', '行政'];
    const subTypeMap = {
      '人事': ['入职申请', '离职申请', '转正申请', '调岗申请', '加薪申请'],
      '考勤': ['请假申请', '加班申请', '出差申请', '外出申请', '补卡申请'],
      '财务': ['报销申请', '借款申请', '付款申请', '发票申请', '预算申请'],
      '行政': ['用品申请', '资产申请', '会议室申请', '用车申请', '印章申请']
    };
    const statusList = ['待审批', '审批中', '已通过', '已驳回'];
    const urgencyList = ['普通', '紧急', '特急'];

    for (let i = 0; i < 30; i++) {
      const type = approvalTypes[i % approvalTypes.length];
      const subTypes = subTypeMap[type];
      const subType = subTypes[i % subTypes.length];
      const applicant = insertedEmployees[i % insertedEmployees.length];
      const status = statusList[i % statusList.length];

      // 构建审批流程（2-3个审批人）
      const flowLength = 2 + (i % 2);
      const approvalFlow = [];
      for (let j = 0; j < flowLength; j++) {
        const approver = insertedEmployees[(i + j + 1) % insertedEmployees.length];
        approvalFlow.push({
          nodeId: j + 1,
          nodeName: `审批节点${j + 1}`,
          approverId: approver._id,
          approverName: approver.name,
          approverPosition: approver.position,
          action: status === '待审批' ? '待审批' :
            status === '已驳回' && j === 0 ? '驳回' :
              status === '已通过' ? '同意' :
                j < 1 ? '同意' : '待审批',
          comment: j === 0 && status !== '待审批' ? '同意该申请' : '',
          approvalDate: j === 0 && status !== '待审批' ? new Date(Date.now() - Math.random() * 5 * 24 * 60 * 60 * 1000) : null,
          isRequired: true
        });
      }

      // 日期范围（考勤类）
      let startDate, endDate, duration;
      if (type === '考勤') {
        startDate = new Date(Date.now() + Math.random() * 10 * 24 * 60 * 60 * 1000);
        duration = Math.floor(Math.random() * 5) + 1;
        endDate = new Date(startDate.getTime() + duration * 24 * 60 * 60 * 1000);
      }

      // 金额（财务类）
      const amount = type === '财务' ? Math.floor(Math.random() * 10000) + 500 : 0;

      approvals.push({
        approvalNumber: `${type === '人事' ? 'HR' : type === '考勤' ? 'ATT' : type === '财务' ? 'FIN' : 'ADM'}202412${String(i + 1).padStart(4, '0')}`,
        type,
        subType,
        title: `${subType} - ${applicant.name}`,
        content: `申请${subType}，具体事由：${type === '考勤' ? '因个人事务需要' : type === '财务' ? '业务相关费用' : type === '人事' ? '个人发展需要' : '工作需要'}`,
        amount,
        startDate,
        endDate,
        duration,
        applicantId: applicant._id,
        applicantName: applicant.name,
        applicantDepartment: applicant.departmentName,
        applicantPosition: applicant.position,
        status,
        urgency: urgencyList[i % urgencyList.length],
        approvalFlow,
        ccList: i % 3 === 0 ? [{
          employeeId: insertedEmployees[(i + 5) % insertedEmployees.length]._id,
          employeeName: insertedEmployees[(i + 5) % insertedEmployees.length].name,
          readStatus: false
        }] : [],
        completedDate: status === '已通过' || status === '已驳回' ? new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000) : null,
        createdAt: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000)
      });
    }

    const insertedApprovals = await Approval.insertMany(approvals);
    console.log(`✅ 已创建 ${insertedApprovals.length} 条审批记录`);

    console.log('\n✅ 虚拟数据生成完成！');
    console.log(`📊 数据统计：`);
    console.log(`   - 客户: ${customers.length}`);
    console.log(`   - 产品: ${products.length}`);
    console.log(`   - 订单: ${orders.length}`);
    console.log(`   - 合同: ${contracts.length}`);
    console.log(`   - 销售机会: ${opportunities.length}`);
    console.log(`   - 任务: ${tasks.length}`);
    console.log(`   - 库存记录: ${inventories.length}`);
    console.log(`   - 联系人: ${insertedContacts.length}`);
    console.log(`   - 跟进记录: ${insertedFollowUps.length}`);
    console.log(`   - 回款记录: ${insertedPayments.length}`);
    console.log(`   - 发票记录: ${insertedInvoices.length}`);
    console.log(`   - 部门: ${departments.length}`);
    console.log(`   - 角色: ${roles.length}`);
    console.log(`   - 员工: ${insertedEmployees.length}`);
    console.log(`   - 审批记录: ${insertedApprovals.length}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ 生成虚拟数据时出错:', error);
    process.exit(1);
  }
};

// 运行脚本
seedDatabase();
