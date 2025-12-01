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

dotenv.config();

// 虚拟数据生成器
const generateCustomers = () => {
  const companies = [
    '北京机械制造有限公司', '上海电子科技有限公司', '深圳精密工业股份公司',
    '广州汽车零部件有限公司', '杭州智能制造有限公司', '苏州精密机械厂',
    '天津化工设备有限公司', '成都自动化设备公司', '武汉重工机械有限公司',
    '南京新材料科技有限公司', '重庆汽车制造有限公司', '西安航空零部件公司',
    '青岛船舶设备有限公司', '大连重工机械厂', '长沙工程机械有限公司',
    '郑州装备制造有限公司', '济南钢铁设备公司', '合肥新能源科技有限公司',
    '厦门电子制造有限公司', '福州精密仪器厂'
  ];

  const names = [
    '张伟', '王芳', '李娜', '刘强', '陈静', '杨洋', '赵敏', '黄磊',
    '周杰', '吴秀', '徐明', '朱丽', '马超', '胡军', '林峰', '何静',
    '罗刚', '高强', '梁伟', '郑华'
  ];

  const industries = ['制造业', '汽车', '电子', '机械', '化工', '其他'];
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
      tags: ['重要客户', '长期合作'].slice(0, Math.floor(Math.random() * 2) + 1),
      notes: `与${company}建立了良好的合作关系，产品质量要求较高。`
    };
  });
};

const generateProducts = () => {
  const productNames = [
    '精密轴承', '齿轮箱', '液压泵', '电机控制器', '伺服电机', '减速器',
    '联轴器', '导轨', '丝杠', '气缸', '电磁阀', '压力传感器',
    '温度传感器', '流量计', 'PLC控制器', '触摸屏', '变频器', '断路器',
    '接触器', '继电器', '开关电源', '变压器', '电缆', '连接器',
    '密封圈', '弹簧', '螺栓', '垫片', '润滑油', '冷却液'
  ];

  const categories = ['原材料', '半成品', '成品', '配件', '其他'];
  const units = ['件', '套', '台', '个', '米', '公斤', '升'];
  const statuses = ['在售', '停产', '开发中'];

  return productNames.map((name, index) => {
    const basePrice = Math.floor(Math.random() * 50000) + 100;
    const cost = Math.floor(basePrice * (0.5 + Math.random() * 0.3));
    
    return {
      name: name,
      code: `PRD${String(index + 1).padStart(4, '0')}`,
      category: categories[index % categories.length],
      unit: units[index % units.length],
      price: basePrice,
      cost: cost,
      stock: Math.floor(Math.random() * 1000),
      description: `${name}是工业自动化领域的重要组件，广泛应用于机械制造、汽车、电子等行业。`,
      specifications: new Map([
        ['规格', `规格${index + 1}`],
        ['材质', '优质钢材'],
        ['精度', '±0.01mm'],
        ['使用寿命', '10年']
      ]),
      status: statuses[Math.floor(Math.random() * statuses.length)],
      salesCount: Math.floor(Math.random() * 500)
    };
  });
};

const generateOrders = (customers, products) => {
  const orders = [];
  const statuses = ['待确认', '生产中', '已发货', '已完成', '已取消'];
  const paymentStatuses = ['未付款', '部分付款', '已付款'];
  const paymentMethods = ['现金', '银行转账', '信用证', '其他'];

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
    console.log('数据清空完成');

    // 获取用户（如果存在）
    const users = await User.find({});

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

    console.log('\n✅ 虚拟数据生成完成！');
    console.log(`📊 数据统计：`);
    console.log(`   - 客户: ${customers.length}`);
    console.log(`   - 产品: ${products.length}`);
    console.log(`   - 订单: ${orders.length}`);
    console.log(`   - 合同: ${contracts.length}`);
    console.log(`   - 销售机会: ${opportunities.length}`);
    console.log(`   - 任务: ${tasks.length}`);
    console.log(`   - 库存记录: ${inventories.length}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ 生成虚拟数据时出错:', error);
    process.exit(1);
  }
};

// 运行脚本
seedDatabase();

