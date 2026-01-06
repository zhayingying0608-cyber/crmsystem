const mongoose = require('mongoose');
const Order = require('./models/Order');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
const Contract = require('./models/Contract');
const Opportunity = require('./models/Opportunity');
const Inventory = require('./models/Inventory');
const User = require('./models/User');
require('dotenv').config();

// 连接数据库
mongoose
    .connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(() => {
        console.log('MongoDB连接成功');
        populate();
    })
    .catch(err => {
        console.error('MongoDB连接失败:', err);
        process.exit(1);
    });

function randomPick(list) {
    return list[Math.floor(Math.random() * list.length)];
}

function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

async function populate() {
    try {
        const admin = await User.findOne();
        if (!admin) {
            console.error('缺少用户数据，无法生成库存记录（operator必填）');
            process.exit(1);
        }

        const [orders, customers, products] = await Promise.all([
            Order.find({}).limit(400),
            Customer.find({}).limit(400),
            Product.find({}).limit(400)
        ]);

        console.log(`现有数据 -> 订单: ${orders.length}, 客户: ${customers.length}, 产品: ${products.length}`);

        // 1) 创建销售机会（基于订单/客户）
        const existingOppCount = await Opportunity.countDocuments();
        if (existingOppCount === 0) {
            const opps = [];
            const stagePool = ['初步接触', '需求分析', '方案报价', '商务谈判', '合同签署', '已成交'];
            orders.slice(0, 300).forEach((order, idx) => {
                opps.push({
                    opportunityNumber: `OPP${String(idx + 1).padStart(5, '0')}`,
                    customerId: order.customerId,
                    customerName: order.customerName,
                    title: `${order.vehicleInfo?.manufacturer || '车辆'} 销售机会`,
                    expectedAmount: order.totalAmount || 0,
                    probability: Math.min(90, 30 + Math.floor(Math.random() * 60)),
                    stage: randomPick(stagePool),
                    expectedCloseDate: addDays(order.orderDate || new Date(), 30 + Math.floor(Math.random() * 90)),
                    source: randomPick(['客户推荐', '展会', '网络推广', '电话咨询', '合作伙伴']),
                    assignedTo: admin._id,
                    assignedToName: admin.username || 'admin',
                    notes: '由订单生成的销售机会'
                });
            });
            if (opps.length) {
                await Opportunity.insertMany(opps);
                console.log(`✅ 创建销售机会: ${opps.length}`);
            }
        } else {
            console.log('销售机会已存在，跳过生成');
        }

        // 2) 创建合同（基于订单）
        const existingContractCount = await Contract.countDocuments();
        if (existingContractCount === 0) {
            const contracts = [];
            orders.slice(0, 300).forEach((order, idx) => {
                const start = order.orderDate || new Date();
                const end = addDays(start, 180 + Math.floor(Math.random() * 120));
                const number = `CTR${String(idx + 1).padStart(5, '0')}`;
                contracts.push({
                    contractNumber: number,
                    customerId: order.customerId,
                    customerName: order.customerName,
                    title: `${order.vehicleInfo?.manufacturer || '车辆'} 采购合同`,
                    type: randomPick(['销售合同', '框架合同', '服务合同']),
                    amount: order.totalAmount || 0,
                    startDate: start,
                    endDate: end,
                    status: randomPick(['执行中', '已签署', '已完成']),
                    paymentTerms: randomPick(['预付款', '分期付款', '月结', '其他']),
                    signedDate: addDays(start, 3),
                    signedBy: admin.username || 'admin',
                    notes: '由订单生成的合同'
                });
            });
            if (contracts.length) {
                await Contract.insertMany(contracts);
                console.log(`✅ 创建合同: ${contracts.length}`);
            }
        } else {
            console.log('合同已存在，跳过生成');
        }

        // 3) 创建库存记录（入库 + 出库）
        const existingInventoryCount = await Inventory.countDocuments();
        if (existingInventoryCount === 0) {
            const inventoryRecords = [];

            // 为每个产品生成一次入库，设置初始库存
            products.forEach((p, idx) => {
                const baseQty = 50 + Math.floor(Math.random() * 50); // 50-100
                inventoryRecords.push({
                    productId: p._id,
                    productName: p.name,
                    productCode: p.code,
                    type: '入库',
                    quantity: baseQty,
                    beforeStock: 0,
                    afterStock: baseQty,
                    unit: p.unit || '件',
                    reason: '采购入库',
                    operator: admin._id,
                    operatorName: admin.username || 'admin',
                    notes: '初始化库存',
                    unitCost: p.cost || Math.max(10, (p.price || 100) * 0.6),
                    totalCost: (p.cost || Math.max(10, (p.price || 100) * 0.6)) * baseQty,
                    createdAt: addDays(new Date(), -30 - idx % 7)
                });
            });

            // 基于订单创建出库记录
            orders.slice(0, 500).forEach((order, idx) => {
                (order.products || []).forEach(prod => {
                    const qty = prod.quantity || 1;
                    inventoryRecords.push({
                        productId: prod.productId,
                        productName: prod.productName,
                        productCode: '',
                        type: '出库',
                        quantity: qty,
                        beforeStock: 100, // 简化：假设有足够库存
                        afterStock: Math.max(0, 100 - qty),
                        unit: '件',
                        reason: '销售出库',
                        relatedOrderId: order._id,
                        relatedOrderNumber: order.orderNumber,
                        operator: admin._id,
                        operatorName: admin.username || 'admin',
                        notes: '根据订单出库',
                        unitCost: prod.unitPrice || 0,
                        totalCost: (prod.unitPrice || 0) * qty,
                        createdAt: addDays(order.orderDate || new Date(), 1 + (idx % 5))
                    });
                });
            });

            if (inventoryRecords.length) {
                await Inventory.insertMany(inventoryRecords);
                console.log(`✅ 创建库存记录: ${inventoryRecords.length}`);
            }
        } else {
            console.log('库存记录已存在，跳过生成');
        }

        // 汇总
        const summary = await Promise.all([
            Contract.countDocuments(),
            Opportunity.countDocuments(),
            Inventory.countDocuments()
        ]);
        console.log(`完成。合同: ${summary[0]}, 机会: ${summary[1]}, 库存: ${summary[2]}`);
    } catch (error) {
        console.error('生成数据失败:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

