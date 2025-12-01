/**
 * 登录 API 测试脚本
 * 使用方法：node test-login.js
 */

const http = require('http');

const API_BASE = 'localhost:3001';

function makeRequest(path, data) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(data);
    
    const options = {
      hostname: 'localhost',
      port: 3001,
      path: `/api${path}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

async function testLogin() {
  console.log('🧪 测试登录 API...\n');

  // 测试数据
  const testCases = [
    {
      name: '正确邮箱和密码',
      data: { email: 'admin@test.com', password: 'password123' }
    },
    {
      name: '错误密码',
      data: { email: 'admin@test.com', password: 'wrongpassword' }
    },
    {
      name: '不存在的邮箱',
      data: { email: 'nonexistent@test.com', password: 'password123' }
    },
    {
      name: '缺少邮箱',
      data: { password: 'password123' }
    },
    {
      name: '缺少密码',
      data: { email: 'admin@test.com' }
    }
  ];

  for (const testCase of testCases) {
    console.log(`📝 测试: ${testCase.name}`);
    try {
      const response = await makeRequest('/auth/login', testCase.data);
      console.log(`   状态码: ${response.status}`);
      console.log(`   响应: ${JSON.stringify(response.data, null, 2)}`);
    } catch (error) {
      console.log(`   错误: ${error.message}`);
    }
    console.log('');
  }
}

// 运行测试
testLogin().catch(console.error);

