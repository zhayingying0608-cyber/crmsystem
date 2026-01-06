const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const Order = require('./models/Order');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
require('dotenv').config();

// 连接数据库
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('MongoDB连接成功');
        importCarData();
    })
    .catch(err => {
        console.error('MongoDB连接失败:', err);
        process.exit(1);
    });

// 解析里程数，提取数字
function parseMiles(milesStr) {
    if (!milesStr) return '0 miles';
    return milesStr.trim();
}

// 从里程数字符串中提取数字
function parseMilesNumber(milesStr) {
    if (!milesStr) return 0;
    const match = milesStr.toString().match(/([\d,]+)/);
    if (match) {
        return parseInt(match[1].replace(/,/g, '')) || 0;
    }
    return 0;
}

// 解析年份
function parseYear(yearStr) {
    if (!yearStr) return null;
    const year = parseInt(yearStr);
    return isNaN(year) ? null : year;
}

// 解析数字字段
function parseNumber(value) {
    if (!value && value !== 0) return null;
    const num = typeof value === 'string' ? parseFloat(value.trim()) : value;
    return isNaN(num) ? null : num;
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

// 生成订单号
function generateOrderNumber(index) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const sequence = String(index + 1).padStart(6, '0');
    return `ORD${year}${month}${day}${sequence}`;
}

// 客户缓存，避免重复查询
const customerCache = new Map();

// 英文名字列表
const firstNames = [
    'James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph',
    'Thomas', 'Charles', 'Christopher', 'Daniel', 'Matthew', 'Anthony', 'Mark',
    'Donald', 'Steven', 'Paul', 'Andrew', 'Joshua', 'Kenneth', 'Kevin', 'Brian',
    'George', 'Edward', 'Ronald', 'Timothy', 'Jason', 'Jeffrey', 'Ryan',
    'Sarah', 'Emily', 'Jessica', 'Ashley', 'Amanda', 'Melissa', 'Nicole', 'Michelle',
    'Kimberly', 'Amy', 'Angela', 'Stephanie', 'Rachel', 'Lauren', 'Megan', 'Elizabeth',
    'Lisa', 'Nancy', 'Karen', 'Betty', 'Helen', 'Sandra', 'Donna', 'Carol'
];

const lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
    'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Wilson', 'Anderson', 'Thomas',
    'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White', 'Harris',
    'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young',
    'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
    'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
    'Carter', 'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker'
];

// 公司名称前缀
const companyPrefixes = [
    'Global', 'United', 'Premier', 'Elite', 'Advanced', 'Superior', 'Premium', 'Prime',
    'Royal', 'Imperial', 'National', 'International', 'Continental', 'Pacific', 'Atlantic',
    'Metro', 'Urban', 'City', 'Regional', 'Central', 'Western', 'Eastern', 'Northern', 'Southern'
];

// 公司类型后缀
const companyTypes = [
    'Automotive Group', 'Auto Sales Inc.', 'Car Dealership', 'Automotive Solutions',
    'Vehicle Services', 'Auto Trading Co.', 'Car Sales & Service', 'Automotive Partners',
    'Auto Retail Group', 'Vehicle Solutions', 'Car Center', 'Auto Express',
    'Motor Sales', 'Automotive Services', 'Car World', 'Auto Plaza'
];

// 生成随机的英文客户名称
function generateCustomerName(customerId) {
    // 使用customerId作为随机种子，确保同一ID总是生成相同的名称
    const idStr = String(customerId);
    const seed = parseInt(idStr.slice(-6)) || parseInt(idStr);

    const firstNameIndex = seed % firstNames.length;
    const lastNameIndex = (seed * 7) % lastNames.length;

    return `${firstNames[firstNameIndex]} ${lastNames[lastNameIndex]}`;
}

// 生成随机的英文公司名称
function generateCompanyName(customerId) {
    const idStr = String(customerId);
    const seed = parseInt(idStr.slice(-6)) || parseInt(idStr);

    const prefixIndex = seed % companyPrefixes.length;
    const typeIndex = (seed * 11) % companyTypes.length;

    return `${companyPrefixes[prefixIndex]} ${companyTypes[typeIndex]}`;
}

// 生成邮箱地址（基于客户名称）
function generateEmail(customerName, customerId) {
    // 将名称转换为邮箱格式：FirstName.LastName@example.com
    const nameParts = customerName.toLowerCase().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts[1] || '';

    // 如果有重名，添加ID后缀
    const emailSuffix = customerId ? `${customerId % 10000}` : '';
    const email = lastName
        ? `${firstName}.${lastName}${emailSuffix ? emailSuffix : ''}@autodealer.com`
        : `${firstName}${emailSuffix ? emailSuffix : ''}@autodealer.com`;

    return email.replace(/\s+/g, '');
}

// 创建或获取客户
async function getOrCreateCustomer(customerId) {
    // 检查缓存
    if (customerCache.has(customerId)) {
        return customerCache.get(customerId);
    }

    // 生成客户信息
    const customerName = generateCustomerName(customerId);
    const companyName = generateCompanyName(customerId);
    const email = generateEmail(customerName, customerId);

    // 先通过 email 查找
    let customer = await Customer.findOne({ email: email });

    if (!customer) {
        // 创建新客户，使用随机生成的英文名称
        customer = new Customer({
            name: customerName,
            company: companyName,
            email: email,
            phone: `+1-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 900) + 100}-${String(customerId).slice(-4).padStart(4, '0')}`,
            industry: '汽车销售',
            customerType: '活跃客户',
            customerValue: '中价值'
        });
        await customer.save();
        console.log(`创建新客户: ${customer.name} - ${customer.company} (${customer.email})`);
    }

    // 存入缓存
    customerCache.set(customerId, customer);
    return customer;
}

// 创建或获取产品（汽车）
async function getOrCreateProduct(manufacturer, model, year, price) {
    const productName = `${manufacturer} ${model} ${year}`;
    const productCode = `${manufacturer}_${model}_${year}`.replace(/\s+/g, '_').toUpperCase();

    let product = await Product.findOne({ code: productCode });

    // 价格兜底：如果导入价为空，则置0
    const safePrice = price || 0;
    const safeCost = safePrice ? Math.max(0, safePrice * 0.6) : undefined;

    if (!product) {
        product = new Product({
            name: productName,
            code: productCode,
            category: '车身附件', // 汽车作为产品
            unit: '辆',
            price: safePrice,
            cost: safeCost,
            stock: 1,
            status: '在售',
            description: `${manufacturer} ${model} ${year}年款`
        });
        await product.save();
        console.log(`创建新产品: ${productName}，价格: ${safePrice}`);
    } else if (safePrice > 0 && (!product.price || product.price === 0)) {
        // 如果已有产品但价格为0，用本次导入的价格修正
        product.price = safePrice;
        if (!product.cost && safeCost !== undefined) {
            product.cost = safeCost;
        }
        await product.save();
        console.log(`更新产品价格: ${productName} -> ${safePrice}`);
    }

    return product;
}

// 导入汽车数据
async function importCarData() {
    const csvPath = path.join(__dirname, '..', 'car.csv');

    if (!fs.existsSync(csvPath)) {
        console.error(`文件不存在: ${csvPath}`);
        process.exit(1);
    }

    console.log('开始导入汽车销售数据...');
    console.log(`CSV文件路径: ${csvPath}`);

    const rawRows = [];
    let rowCount = 0;

    return new Promise((resolve, reject) => {
        fs.createReadStream(csvPath)
            .pipe(csv({
                skipEmptyLines: true,
                skipLinesWithError: true
            }))
            .on('data', (row) => {
                rowCount++;
                rawRows.push(row);

                // 调试：打印第一行数据
                if (rowCount === 1) {
                    console.log('第一行数据示例:', JSON.stringify(row, null, 2));
                }

                if (rowCount % 100 === 0) {
                    console.log(`已读取 ${rowCount} 行...`);
                }
            })
            .on('end', async () => {
                console.log(`\n数据读取完成，共 ${rowCount} 行`);
                console.log('开始处理数据...');

                const orders = [];
                let successCount = 0;
                let errorCount = 0;

                // 处理每一行数据
                for (let i = 0; i < rawRows.length; i++) {
                    const row = rawRows[i];

                    try {
                        // 尝试不同的字段名（可能有空格）
                        const customerId = (row['Customer_Id'] || row['Customer_Id '] || row['customer_id'] || row['customer_Id'])?.toString().trim();
                        if (!customerId) {
                            console.warn(`第 ${i + 1} 行: 缺少 Customer_Id，跳过`);
                            errorCount++;
                            continue;
                        }

                        // 解析数据
                        const manufacturer = row['Manufacturer']?.trim() || '';
                        const model = row['Model']?.trim() || '';
                        const year = parseYear(row['Year']);
                        const price = parseNumber(row['Price']);
                        const miles = parseMiles(row['Miles '] || row['Miles']); // 注意可能有空格
                        const milesNumber = parseMilesNumber(row['Miles '] || row['Miles']);
                        const modelType = row['Model Type']?.trim() || '';
                        const fuelTank = row['Fuel tank']?.trim() || '';
                        const fuelTankCapacity = parseFuelTankCapacity(fuelTank);
                        const color = row['Color']?.trim() || '';
                        const gearBox = row['Gear box']?.trim() || '';
                        const fuelType = row['Fuel type']?.trim() || '';
                        const airbags = parseNumber(row['Airbags']);
                        const cylinders = parseNumber(row['Cylinders']);
                        const owner = parseNumber(row['Owner']);
                        const services = parseNumber(row['Services']);

                        // 计算字段
                        const vehicleAge = calculateVehicleAge(year);
                        const priceRange = calculatePriceRange(price);
                        const condition = calculateCondition(year, milesNumber);
                        const averageMilesPerYear = calculateAverageMilesPerYear(year, milesNumber);
                        const isNewVehicle = vehicleAge !== null && vehicleAge < 3;
                        const isHighMileage = milesNumber > 150000;

                        // 获取或创建客户
                        const customer = await getOrCreateCustomer(customerId);

                        // 获取或创建产品（带价格，用于修正产品单价为0的问题）
                        const product = await getOrCreateProduct(manufacturer, model, year || 2000, price);

                        // 创建订单
                        const orderNumber = generateOrderNumber(i);
                        const orderDate = year ? new Date(year, 0, 1) : new Date();

                        const order = new Order({
                            orderNumber: orderNumber,
                            customerId: customer._id,
                            customerName: customer.name,
                            products: [{
                                productId: product._id,
                                productName: product.name,
                                quantity: 1,
                                unitPrice: price || 0,
                                subtotal: price || 0
                            }],
                            totalAmount: price || 0,
                            status: '已完成', // 假设这些是已完成的订单
                            orderDate: orderDate,
                            deliveryDate: orderDate,
                            paymentStatus: '已付款',
                            paymentMethod: '银行转账',
                            vehicleInfo: {
                                manufacturer: manufacturer,
                                model: model,
                                modelType: modelType,
                                year: year,
                                miles: miles,
                                milesNumber: milesNumber,
                                fuelTank: fuelTank,
                                fuelTankCapacity: fuelTankCapacity,
                                color: color,
                                gearBox: gearBox,
                                fuelType: fuelType,
                                airbags: airbags,
                                cylinders: cylinders,
                                owner: owner,
                                services: services,
                                // 计算字段
                                vehicleAge: vehicleAge,
                                priceRange: priceRange,
                                condition: condition,
                                averageMilesPerYear: averageMilesPerYear,
                                isNewVehicle: isNewVehicle,
                                isHighMileage: isHighMileage
                            }
                        });

                        orders.push(order);
                        successCount++;

                        if ((i + 1) % 100 === 0) {
                            console.log(`已处理 ${i + 1}/${rawRows.length} 行...`);
                        }
                    } catch (error) {
                        console.error(`第 ${i + 1} 行处理失败:`, error.message);
                        errorCount++;
                    }
                }

                console.log(`\n数据处理完成:`);
                console.log(`成功解析: ${successCount} 条`);
                console.log(`失败: ${errorCount} 条`);
                console.log(`准备导入 ${orders.length} 条订单...`);

                try {
                    // 批量插入订单
                    if (orders.length > 0) {
                        // 删除现有订单（可选，如果需要重新导入）
                        // await Order.deleteMany({});

                        // 批量插入
                        const result = await Order.insertMany(orders, { ordered: false });
                        console.log(`\n✅ 成功导入 ${result.length} 条订单！`);

                        // 更新客户统计
                        console.log('更新客户统计信息...');
                        const customerIds = [...new Set(orders.map(o => o.customerId.toString()))];
                        for (const customerId of customerIds) {
                            const customerOrders = await Order.find({ customerId: customerId });
                            const totalOrders = customerOrders.length;
                            const totalAmount = customerOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
                            const lastOrderDate = customerOrders
                                .map(o => o.orderDate)
                                .sort((a, b) => b - a)[0];

                            await Customer.updateOne(
                                { _id: customerId },
                                {
                                    $set: {
                                        totalOrders: totalOrders,
                                        totalAmount: totalAmount,
                                        lastOrderDate: lastOrderDate
                                    }
                                }
                            );
                        }
                        console.log('✅ 客户统计信息更新完成！');
                    }

                    console.log('\n导入完成！');
                    resolve();
                } catch (error) {
                    console.error('导入失败:', error);
                    reject(error);
                } finally {
                    mongoose.connection.close();
                    process.exit(0);
                }
            })
            .on('error', (error) => {
                console.error('读取CSV文件失败:', error);
                reject(error);
                mongoose.connection.close();
                process.exit(1);
            });
    });
}

