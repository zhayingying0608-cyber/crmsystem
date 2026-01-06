const mongoose = require('mongoose');
const Order = require('./models/Order');
const Product = require('./models/Product');
require('dotenv').config();

// 连接数据库
mongoose
    .connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(() => {
        console.log('MongoDB连接成功');
        fixPrices();
    })
    .catch(err => {
        console.error('MongoDB连接失败:', err);
        process.exit(1);
    });

async function fixPrices() {
    try {
        // 找出价格为0或缺失的产品
        const badProducts = await Product.find({
            $or: [{ price: { $exists: false } }, { price: { $lte: 0 } }]
        });

        if (badProducts.length === 0) {
            console.log('未发现单价为0的产品，无需修复。');
            process.exit(0);
        }

        console.log(`发现 ${badProducts.length} 个单价为0的产品，开始修复...`);

        let updated = 0;

        for (const p of badProducts) {
            // 查找引用该产品的订单条目，取第一个有单价的
            const order = await Order.findOne({
                'products.productId': p._id,
                'products.unitPrice': { $gt: 0 }
            }, { 'products.$': 1, totalAmount: 1 }).lean();

            if (order && order.products && order.products.length) {
                const unitPrice = order.products[0].unitPrice || 0;
                if (unitPrice > 0) {
                    p.price = unitPrice;
                    p.cost = p.cost || Math.max(0, unitPrice * 0.6);
                    await p.save();
                    updated++;
                    console.log(`更新产品 ${p.code}: price=${unitPrice}`);
                }
            }
        }

        console.log(`完成修复。更新产品数: ${updated}`);
    } catch (error) {
        console.error('修复失败:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

