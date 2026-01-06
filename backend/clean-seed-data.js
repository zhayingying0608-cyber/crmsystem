const mongoose = require('mongoose');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
const Order = require('./models/Order');
const Contract = require('./models/Contract');
const Opportunity = require('./models/Opportunity');
const Task = require('./models/Task');
const Inventory = require('./models/Inventory');
require('dotenv').config();

// 连接数据库
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('MongoDB连接成功');
        cleanSeedData();
    })
    .catch(err => {
        console.error('MongoDB连接失败:', err);
        process.exit(1);
    });

// 识别虚拟数据的特征
const isSeedCustomer = (customer) => {
    // seed数据中的公司名称列表
    const seedCompanies = [
        '一汽大众汽车有限公司', '上海通用汽车有限公司', '广州本田汽车有限公司',
        '东风日产汽车有限公司', '长安福特汽车有限公司', '北京奔驰汽车有限公司',
        '华晨宝马汽车有限公司', '吉利汽车控股有限公司', '比亚迪汽车工业有限公司',
        '长城汽车股份有限公司', '奇瑞汽车股份有限公司', '上汽大众汽车有限公司',
        '广汽丰田汽车有限公司', '东风本田汽车有限公司', '北京现代汽车有限公司',
        '江淮汽车集团股份有限公司', '长安汽车股份有限公司', '蔚来汽车科技有限公司',
        '小鹏汽车科技有限公司', '理想汽车制造有限公司'
    ];

    // seed数据中的姓名列表
    const seedNames = [
        '张伟', '王芳', '李娜', '刘强', '陈静', '杨洋', '赵敏', '黄磊',
        '周杰', '吴秀', '徐明', '朱丽', '马超', '胡军', '林峰', '何静',
        '罗刚', '高强', '梁伟', '郑华'
    ];

    // 检查是否是seed数据
    if (seedCompanies.includes(customer.company)) {
        return true;
    }

    if (seedNames.includes(customer.name)) {
        return true;
    }

    // 检查邮箱格式（seed数据可能使用特定格式）
    if (customer.email && !customer.email.includes('@autodealer.com') && !customer.email.includes('@example.com')) {
        // 如果邮箱不是autodealer.com或example.com格式，可能是seed数据
        if (customer.email.includes('@') && !customer.email.match(/customer\d+@example\.com/)) {
            return true;
        }
    }

    return false;
};

// 清理seed数据
async function cleanSeedData() {
    try {
        console.log('开始清理虚拟seed数据...\n');

        // 1. 清理客户数据
        console.log('1. 清理客户数据...');
        const allCustomers = await Customer.find({});
        const seedCustomerIds = [];

        for (const customer of allCustomers) {
            if (isSeedCustomer(customer)) {
                seedCustomerIds.push(customer._id);
            }
        }

        console.log(`   找到 ${seedCustomerIds.length} 个虚拟客户`);

        if (seedCustomerIds.length > 0) {
            // 删除这些客户的订单
            const deletedOrders = await Order.deleteMany({ customerId: { $in: seedCustomerIds } });
            console.log(`   删除了 ${deletedOrders.deletedCount} 个相关订单`);

            // 删除这些客户的合同
            const deletedContracts = await Contract.deleteMany({ customerId: { $in: seedCustomerIds } });
            console.log(`   删除了 ${deletedContracts.deletedCount} 个相关合同`);

            // 删除这些客户的机会
            const deletedOpportunities = await Opportunity.deleteMany({ customerId: { $in: seedCustomerIds } });
            console.log(`   删除了 ${deletedOpportunities.deletedCount} 个相关机会`);

            // 删除这些客户的任务
            const deletedTasks = await Task.deleteMany({ customerId: { $in: seedCustomerIds } });
            console.log(`   删除了 ${deletedTasks.deletedCount} 个相关任务`);

            // 删除客户
            const deletedCustomers = await Customer.deleteMany({ _id: { $in: seedCustomerIds } });
            console.log(`   删除了 ${deletedCustomers.deletedCount} 个虚拟客户`);
        }

        // 2. 清理产品数据（删除没有订单关联的产品）
        console.log('\n2. 清理产品数据...');
        const productsWithOrders = await Order.distinct('products.productId');
        const allProducts = await Product.find({});
        const unusedProductIds = [];

        for (const product of allProducts) {
            // 检查产品是否在订单中使用
            const isUsed = productsWithOrders.some(pid => pid && pid.toString() === product._id.toString());

            // 检查是否是seed数据的产品（通过名称或代码特征）
            const isSeedProduct = product.name && (
                product.name.includes('发动机') ||
                product.name.includes('变速箱') ||
                product.name.includes('制动') ||
                product.name.includes('悬挂') ||
                product.code && product.code.match(/^[A-Z]{2,4}\d{4,6}$/) // seed数据的产品代码格式
            );

            if (!isUsed && isSeedProduct) {
                unusedProductIds.push(product._id);
            }
        }

        if (unusedProductIds.length > 0) {
            const deletedProducts = await Product.deleteMany({ _id: { $in: unusedProductIds } });
            console.log(`   删除了 ${deletedProducts.deletedCount} 个未使用的虚拟产品`);
        }

        // 3. 清理订单数据（删除没有车辆信息的订单，这些可能是seed数据）
        console.log('\n3. 清理订单数据...');
        const ordersWithoutVehicleInfo = await Order.find({
            $or: [
                { 'vehicleInfo.manufacturer': { $exists: false } },
                { 'vehicleInfo.manufacturer': null }
            ]
        });

        const seedOrderIds = ordersWithoutVehicleInfo.map(o => o._id);

        if (seedOrderIds.length > 0) {
            // 删除这些订单相关的合同
            await Contract.deleteMany({ orderId: { $in: seedOrderIds } });

            // 删除订单
            const deletedOrders = await Order.deleteMany({ _id: { $in: seedOrderIds } });
            console.log(`   删除了 ${deletedOrders.deletedCount} 个虚拟订单`);
        }

        // 4. 清理合同数据（删除没有关联真实客户的合同）
        console.log('\n4. 清理合同数据...');
        const realCustomerIds = await Customer.distinct('_id');
        const deletedContracts = await Contract.deleteMany({
            customerId: { $nin: realCustomerIds }
        });
        console.log(`   删除了 ${deletedContracts.deletedCount} 个虚拟合同`);

        // 5. 清理机会数据
        console.log('\n5. 清理机会数据...');
        const deletedOpportunities = await Opportunity.deleteMany({
            customerId: { $nin: realCustomerIds }
        });
        console.log(`   删除了 ${deletedOpportunities.deletedCount} 个虚拟机会`);

        // 6. 清理任务数据
        console.log('\n6. 清理任务数据...');
        const deletedTasks = await Task.deleteMany({
            customerId: { $nin: realCustomerIds }
        });
        console.log(`   删除了 ${deletedTasks.deletedCount} 个虚拟任务`);

        // 7. 清理库存数据（删除没有关联真实产品的库存）
        console.log('\n7. 清理库存数据...');
        const realProductIds = await Product.distinct('_id');
        const deletedInventory = await Inventory.deleteMany({
            productId: { $nin: realProductIds }
        });
        console.log(`   删除了 ${deletedInventory.deletedCount} 个虚拟库存记录`);

        // 统计最终数据
        console.log('\n✅ 清理完成！\n');
        console.log('最终数据统计:');
        const finalStats = {
            customers: await Customer.countDocuments(),
            products: await Product.countDocuments(),
            orders: await Order.countDocuments(),
            contracts: await Contract.countDocuments(),
            opportunities: await Opportunity.countDocuments(),
            tasks: await Task.countDocuments(),
            inventory: await Inventory.countDocuments()
        };

        console.log(`   客户: ${finalStats.customers}`);
        console.log(`   产品: ${finalStats.products}`);
        console.log(`   订单: ${finalStats.orders}`);
        console.log(`   合同: ${finalStats.contracts}`);
        console.log(`   机会: ${finalStats.opportunities}`);
        console.log(`   任务: ${finalStats.tasks}`);
        console.log(`   库存: ${finalStats.inventory}`);

        // 验证真实数据
        const realOrders = await Order.countDocuments({ 'vehicleInfo.manufacturer': { $exists: true } });
        const realCustomers = await Customer.countDocuments({ email: /@autodealer\.com$/ });
        console.log(`\n真实数据验证:`);
        console.log(`   包含车辆信息的订单: ${realOrders}`);
        console.log(`   从CSV导入的客户: ${realCustomers}`);

    } catch (error) {
        console.error('清理失败:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

