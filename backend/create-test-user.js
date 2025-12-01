/**
 * 创建测试用户脚本
 * 使用方法：node create-test-user.js
 */

const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

async function createTestUser() {
  try {
    // 连接数据库
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB 连接成功');

    // 检查用户是否已存在
    const existingUser = await User.findOne({ email: 'admin@test.com' });
    if (existingUser) {
      console.log('ℹ️  测试用户已存在:');
      console.log(`   邮箱: ${existingUser.email}`);
      console.log(`   用户名: ${existingUser.username}`);
      console.log(`   角色: ${existingUser.role}`);
      await mongoose.disconnect();
      return;
    }

    // 创建测试用户
    const testUser = new User({
      username: 'admin',
      email: 'admin@test.com',
      password: 'password123', // 会自动加密
      name: '管理员',
      role: 'admin'
    });

    await testUser.save();
    console.log('✅ 测试用户创建成功:');
    console.log(`   邮箱: ${testUser.email}`);
    console.log(`   用户名: ${testUser.username}`);
    console.log(`   密码: password123`);
    console.log(`   角色: ${testUser.role}`);

    await mongoose.disconnect();
    console.log('✅ 数据库连接已关闭');
  } catch (error) {
    console.error('❌ 错误:', error.message);
    process.exit(1);
  }
}

createTestUser();

