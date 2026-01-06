const mongoose = require('mongoose');
const Order = require('./models/Order');
require('dotenv').config();

// 连接数据库
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('MongoDB连接成功');
        updateVehicleInfoFields();
    })
    .catch(err => {
        console.error('MongoDB连接失败:', err);
        process.exit(1);
    });

// 从里程数字符串中提取数字
function parseMilesNumber(milesStr) {
    if (!milesStr) return 0;
    const match = milesStr.toString().match(/([\d,]+)/);
    if (match) {
        return parseInt(match[1].replace(/,/g, '')) || 0;
    }
    return 0;
}

// 从油箱容量字符串中提取数字（升）
function parseFuelTankCapacity(fuelTankStr) {
    if (!fuelTankStr) return null;
    const match = fuelTankStr.toString().match(/([\d.]+)/);
    if (match) {
        return parseFloat(match[1]) || null;
    }
    return null;
}

// 计算车辆年龄
function calculateVehicleAge(year) {
    if (!year) return null;
    const currentYear = new Date().getFullYear();
    return Math.max(0, currentYear - year);
}

// 计算价格范围分类
function calculatePriceRange(price) {
    if (!price) return '未知';
    if (price < 5000) return '低';
    if (price < 15000) return '中';
    if (price < 30000) return '高';
    return '豪华';
}

// 计算车辆状况
function calculateCondition(year, milesNumber) {
    if (!year || !milesNumber) return '未知';

    const age = calculateVehicleAge(year);
    const avgMilesPerYear = age > 0 ? milesNumber / age : milesNumber;

    if (age < 3 && milesNumber < 30000) return 'Excellent'; // 优秀
    if (age < 5 && milesNumber < 60000 && avgMilesPerYear < 15000) return 'Good'; // 良好
    if (age < 10 && milesNumber < 150000 && avgMilesPerYear < 20000) return 'Fair'; // 一般
    return 'Poor'; // 较差
}

// 计算年均里程数
function calculateAverageMilesPerYear(year, milesNumber) {
    if (!year || !milesNumber) return null;
    const age = calculateVehicleAge(year);
    return age > 0 ? Math.round(milesNumber / age) : milesNumber;
}

// 更新车辆信息字段
async function updateVehicleInfoFields() {
    try {
        console.log('开始更新订单的车辆信息字段...\n');

        // 查找所有包含车辆信息的订单
        const orders = await Order.find({
            'vehicleInfo.manufacturer': { $exists: true }
        });

        console.log(`找到 ${orders.length} 个订单需要更新`);

        let updatedCount = 0;
        let skippedCount = 0;

        for (const order of orders) {
            try {
                const vehicleInfo = order.vehicleInfo;
                if (!vehicleInfo) {
                    skippedCount++;
                    continue;
                }

                // 计算新字段
                const milesNumber = vehicleInfo.milesNumber || parseMilesNumber(vehicleInfo.miles);
                const fuelTankCapacity = vehicleInfo.fuelTankCapacity || parseFuelTankCapacity(vehicleInfo.fuelTank);
                const vehicleAge = vehicleInfo.vehicleAge !== undefined ? vehicleInfo.vehicleAge : calculateVehicleAge(vehicleInfo.year);
                const priceRange = vehicleInfo.priceRange || calculatePriceRange(order.totalAmount);
                const condition = vehicleInfo.condition || calculateCondition(vehicleInfo.year, milesNumber);
                const averageMilesPerYear = vehicleInfo.averageMilesPerYear !== undefined
                    ? vehicleInfo.averageMilesPerYear
                    : calculateAverageMilesPerYear(vehicleInfo.year, milesNumber);
                const isNewVehicle = vehicleAge !== null && vehicleAge < 3;
                const isHighMileage = milesNumber > 150000;

                // 更新订单
                await Order.updateOne(
                    { _id: order._id },
                    {
                        $set: {
                            'vehicleInfo.milesNumber': milesNumber,
                            'vehicleInfo.fuelTankCapacity': fuelTankCapacity,
                            'vehicleInfo.vehicleAge': vehicleAge,
                            'vehicleInfo.priceRange': priceRange,
                            'vehicleInfo.condition': condition,
                            'vehicleInfo.averageMilesPerYear': averageMilesPerYear,
                            'vehicleInfo.isNewVehicle': isNewVehicle,
                            'vehicleInfo.isHighMileage': isHighMileage
                        }
                    }
                );

                updatedCount++;

                if (updatedCount % 100 === 0) {
                    console.log(`已更新 ${updatedCount} 个订单...`);
                }
            } catch (error) {
                console.error(`更新订单 ${order._id} 失败:`, error.message);
                skippedCount++;
            }
        }

        console.log(`\n✅ 更新完成！`);
        console.log(`成功更新: ${updatedCount} 个订单`);
        console.log(`跳过: ${skippedCount} 个订单`);

        // 显示示例数据
        const sampleOrder = await Order.findOne({
            'vehicleInfo.manufacturer': { $exists: true },
            'vehicleInfo.milesNumber': { $exists: true }
        });

        if (sampleOrder) {
            console.log('\n示例订单的车辆信息:');
            console.log(JSON.stringify(sampleOrder.vehicleInfo, null, 2));
        }

        // 统计信息
        const stats = {
            newVehicles: await Order.countDocuments({ 'vehicleInfo.isNewVehicle': true }),
            highMileage: await Order.countDocuments({ 'vehicleInfo.isHighMileage': true }),
            excellent: await Order.countDocuments({ 'vehicleInfo.condition': 'Excellent' }),
            good: await Order.countDocuments({ 'vehicleInfo.condition': 'Good' }),
            fair: await Order.countDocuments({ 'vehicleInfo.condition': 'Fair' }),
            poor: await Order.countDocuments({ 'vehicleInfo.condition': 'Poor' })
        };

        console.log('\n车辆状况统计:');
        console.log(`  新车（<3年）: ${stats.newVehicles}`);
        console.log(`  高里程（>150000 miles）: ${stats.highMileage}`);
        console.log(`  优秀: ${stats.excellent}`);
        console.log(`  良好: ${stats.good}`);
        console.log(`  一般: ${stats.fair}`);
        console.log(`  较差: ${stats.poor}`);

    } catch (error) {
        console.error('更新失败:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

