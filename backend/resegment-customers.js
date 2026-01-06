/**
 * 按规则重算客户类型与客户价值
 * 规则（可按需调整）：
 * - 客户价值（customerValue）
 *   - 高价值：总金额 >= 80000 或 订单数 >= 6
 *   - 中价值：总金额 >= 30000 或 订单数 >= 3
 *   - 低价值：其他
 * - 客户类型（customerType）
 *   - 无订单：潜在客户
 *   - 最近 90 天有订单：活跃客户
 *   - 最近 91-180 天有订单：新客户
 *   - 最近 181-365 天有订单：休眠客户
 *   - 超过 365 天未下单：流失客户
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Customer = require('./models/Customer');
const Order = require('./models/Order');

dotenv.config();

// 分层阈值（可按需调整）
const VALUE_RULES = {
    high: { amount: 20000, orders: 3 }, // 金额较高或多单
    mid: { amount: 8000, orders: 2 }    // 中等贡献
};

const DAY = 24 * 60 * 60 * 1000;

function classifyValue(totalAmount, totalOrders) {
    if (totalAmount >= VALUE_RULES.high.amount || totalOrders >= VALUE_RULES.high.orders) return '高价值';
    if (totalAmount >= VALUE_RULES.mid.amount || totalOrders >= VALUE_RULES.mid.orders) return '中价值';
    return '低价值';
}

function classifyType(lastOrderDate, totalOrders, createdAt) {
    // 优先用最近创建时间衡量活跃度，避免历史订单年份过旧导致全部判为流失
    const baseDate = createdAt ? new Date(createdAt).getTime() : null;
    const lastDate = lastOrderDate ? new Date(lastOrderDate).getTime() : null;
    const today = Date.now();

    const calcDiff = (t) => (today - t) / DAY;

    if (!totalOrders) return '潜在客户';

    // 如果创建时间很新，直接按创建时间判断
    if (baseDate) {
        const diffCreate = calcDiff(baseDate);
        if (diffCreate <= 90) return '活跃客户';
        if (diffCreate <= 180) return '新客户';
        if (diffCreate <= 365) return '休眠客户';
    }

    // 否则按最近订单时间判断
    if (lastDate) {
        const diffOrder = calcDiff(lastDate);
        if (diffOrder <= 90) return '活跃客户';
        if (diffOrder <= 180) return '新客户';
        if (diffOrder <= 365) return '休眠客户';
    }

    return '流失客户';
}

async function main() {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system';
    await mongoose.connect(mongoUri);

    const stats = await Order.aggregate([
        {
            $group: {
                _id: '$customerId',
                totalOrders: { $sum: 1 },
                totalAmount: { $sum: '$totalAmount' },
                lastOrderDate: { $max: '$orderDate' }
            }
        }
    ]);

    // 预取客户创建时间，用于活跃度判断
    const createdMap = new Map(
        (await Customer.find({}, { _id: 1, createdAt: 1 }).lean()).map((c) => [c._id.toString(), c.createdAt])
    );

    let updated = 0;
    for (const s of stats) {
        const customerValue = classifyValue(s.totalAmount || 0, s.totalOrders || 0);
        const customerType = classifyType(s.lastOrderDate, s.totalOrders || 0, createdMap.get(s._id.toString()));
        await Customer.updateOne(
            { _id: s._id },
            {
                $set: {
                    totalOrders: s.totalOrders || 0,
                    totalAmount: s.totalAmount || 0,
                    lastOrderDate: s.lastOrderDate || null,
                    customerValue,
                    customerType
                }
            }
        );
        updated += 1;
    }

    // 对没有任何订单的客户做兜底
    const allCount = await Customer.countDocuments();
    const touchedIds = stats.map((s) => s._id);
    const untouched = await Customer.updateMany(
        { _id: { $nin: touchedIds } },
        {
            $set: {
                totalOrders: 0,
                totalAmount: 0,
                lastOrderDate: null,
                customerValue: '低价值',
                customerType: '潜在客户'
            }
        }
    );

    console.log(`Updated customers with orders: ${updated}`);
    console.log(`Updated customers without orders: ${untouched.modifiedCount || 0}`);
    console.log(`Total customers: ${allCount}`);

    await mongoose.disconnect();
}

main().catch((err) => {
    console.error('Resegment failed:', err);
    mongoose.disconnect();
});

