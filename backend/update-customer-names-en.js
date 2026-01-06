const mongoose = require('mongoose');
const Customer = require('./models/Customer');
const Order = require('./models/Order');
require('dotenv').config();

// 连接数据库
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => {
        console.log('MongoDB连接成功');
        updateCustomerNames();
    })
    .catch(err => {
        console.error('MongoDB连接失败:', err);
        process.exit(1);
    });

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
    const nameParts = customerName.toLowerCase().split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts[1] || '';

    const emailSuffix = customerId ? `${customerId % 10000}` : '';
    const email = lastName
        ? `${firstName}.${lastName}${emailSuffix ? emailSuffix : ''}@autodealer.com`
        : `${firstName}${emailSuffix ? emailSuffix : ''}@autodealer.com`;

    return email.replace(/\s+/g, '');
}

// 从email中提取customerId
function extractCustomerIdFromEmail(email) {
    // 匹配 customer123456@example.com 或 firstname.lastname1234@autodealer.com
    const match1 = email.match(/customer(\d+)@example\.com/);
    if (match1) return match1[1];

    // 如果已经是新格式的邮箱，需要从客户数据中查找
    return null;
}

// 更新客户名称
async function updateCustomerNames() {
    try {
        console.log('开始更新客户名称为英文名称...');

        // 查找所有需要更新的客户（email包含@example.com的，或者名称包含"客户"的）
        const customers = await Customer.find({
            $or: [
                { email: /@example\.com$/ },
                { name: /^客户 \d+/ },
                { company: /^公司 \d+/ }
            ]
        });

        console.log(`找到 ${customers.length} 个需要更新的客户`);

        let updatedCount = 0;
        let skippedCount = 0;
        const emailMap = new Map(); // 用于跟踪新邮箱，避免重复

        for (const customer of customers) {
            // 从email中提取customerId
            let customerId = extractCustomerIdFromEmail(customer.email);

            // 如果无法从email提取，尝试从名称中提取
            if (!customerId) {
                const nameMatch = customer.name.match(/^客户 (\d+)/);
                if (nameMatch) {
                    customerId = nameMatch[1];
                } else {
                    // 使用_id的后6位作为种子
                    customerId = customer._id.toString().slice(-6);
                }
            }

            // 生成新的名称和邮箱
            const newName = generateCustomerName(customerId);
            const newCompany = generateCompanyName(customerId);
            let newEmail = generateEmail(newName, customerId);

            // 检查邮箱是否已存在
            let emailCounter = 1;
            const originalEmail = newEmail;
            while (emailMap.has(newEmail) || await Customer.findOne({ email: newEmail, _id: { $ne: customer._id } })) {
                const emailParts = originalEmail.split('@');
                newEmail = `${emailParts[0]}${emailCounter}@${emailParts[1]}`;
                emailCounter++;
            }
            emailMap.set(newEmail, true);

            // 生成新的电话号码
            const newPhone = `+1-${Math.floor(Math.random() * 900) + 100}-${Math.floor(Math.random() * 900) + 100}-${String(customerId).slice(-4).padStart(4, '0')}`;

            // 更新客户信息
            await Customer.updateOne(
                { _id: customer._id },
                {
                    $set: {
                        name: newName,
                        company: newCompany,
                        email: newEmail,
                        phone: newPhone
                    }
                }
            );

            updatedCount++;

            if (updatedCount % 100 === 0) {
                console.log(`已更新 ${updatedCount} 个客户...`);
            }
        }

        console.log(`\n客户更新完成！`);
        console.log(`成功更新: ${updatedCount} 个客户`);
        console.log(`跳过: ${skippedCount} 个客户`);

        // 同时更新订单中的customerName
        console.log('\n开始更新订单中的客户名称...');

        const orders = await Order.find().populate('customerId');
        let orderUpdatedCount = 0;

        for (const order of orders) {
            if (order.customerId && order.customerId.name) {
                await Order.updateOne(
                    { _id: order._id },
                    { $set: { customerName: order.customerId.name } }
                );
                orderUpdatedCount++;
            }
        }

        console.log(`更新了 ${orderUpdatedCount} 个订单的客户名称`);

        console.log('\n✅ 所有更新完成！');

        // 显示一些示例
        const samples = await Customer.find({ email: /@autodealer\.com$/ }).limit(5);
        console.log('\n示例客户数据:');
        samples.forEach(c => {
            console.log(`  ${c.name} - ${c.company} (${c.email})`);
        });

    } catch (error) {
        console.error('更新失败:', error);
    } finally {
        mongoose.connection.close();
        process.exit(0);
    }
}

