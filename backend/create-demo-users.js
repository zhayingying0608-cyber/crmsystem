const mongoose = require('mongoose');
const User = require('./models/User');
const Employee = require('./models/Employee');
const Department = require('./models/Department');
const Role = require('./models/Role');
const Approval = require('./models/Approval');
require('dotenv').config();

const DEMO_PASSWORD = 'password123';

const departments = [
  {
    name: '销售部',
    code: 'SALES',
    level: 1,
    status: '正常',
    description: '负责产品销售和客户关系维护'
  },
  {
    name: '财务部',
    code: 'FINANCE',
    level: 1,
    status: '正常',
    description: '负责财务管理和资金运作'
  }
];

const roles = [
  {
    name: '系统管理员',
    code: 'ADMIN',
    level: 1,
    status: '启用',
    isSystem: true,
    description: '拥有系统所有权限',
    permissions: [
      { module: 'customer', actions: ['view', 'create', 'edit', 'delete', 'export', 'import'] },
      { module: 'order', actions: ['view', 'create', 'edit', 'delete', 'export'] },
      { module: 'product', actions: ['view', 'create', 'edit', 'delete', 'export', 'import'] },
      { module: 'contract', actions: ['view', 'create', 'edit', 'delete'] },
      { module: 'employee', actions: ['view', 'create', 'edit', 'delete'] },
      { module: 'department', actions: ['view', 'create', 'edit', 'delete'] },
      { module: 'role', actions: ['view', 'create', 'edit', 'delete'] }
    ]
  },
  {
    name: '销售经理',
    code: 'SALES_MANAGER',
    level: 2,
    status: '启用',
    description: '销售团队管理者',
    permissions: [
      { module: 'customer', actions: ['view', 'create', 'edit', 'export'] },
      { module: 'order', actions: ['view', 'create', 'edit', 'export'] },
      { module: 'contract', actions: ['view', 'create', 'edit'] },
      { module: 'opportunity', actions: ['view', 'create', 'edit', 'delete'] }
    ]
  },
  {
    name: '销售员',
    code: 'SALES',
    level: 3,
    status: '启用',
    description: '普通销售人员',
    permissions: [
      { module: 'customer', actions: ['view', 'create', 'edit'] },
      { module: 'order', actions: ['view', 'create'] },
      { module: 'opportunity', actions: ['view', 'create', 'edit'] }
    ]
  },
  {
    name: '财务人员',
    code: 'FINANCE',
    level: 3,
    status: '启用',
    description: '财务管理人员',
    permissions: [
      { module: 'payment', actions: ['view', 'create', 'edit', 'export'] },
      { module: 'invoice', actions: ['view', 'create', 'edit', 'export'] },
      { module: 'order', actions: ['view'] }
    ]
  }
];

const demoProfiles = [
  {
    user: {
      username: 'admin',
      email: 'admin@test.com',
      name: '系统管理员',
      role: 'admin'
    },
    employee: {
      employeeNumber: 'EMPDEMO0001',
      name: '系统管理员',
      username: 'admin',
      email: 'admin@test.com',
      phone: '13800000000',
      departmentCode: 'SALES',
      position: '总经理',
      roleCode: 'ADMIN',
      gender: '男',
      status: '在职'
    }
  },
  {
    user: {
      username: 'manager.demo',
      email: 'manager@test.com',
      name: '销售经理',
      role: 'manager'
    },
    employee: {
      employeeNumber: 'EMPDEMO0002',
      name: '销售经理',
      username: 'manager.demo',
      email: 'manager@test.com',
      phone: '13800000001',
      departmentCode: 'SALES',
      position: '销售总监',
      roleCode: 'SALES_MANAGER',
      gender: '男',
      status: '在职'
    }
  },
  {
    user: {
      username: 'sales.demo',
      email: 'sales@test.com',
      name: '销售代表',
      role: 'sales'
    },
    employee: {
      employeeNumber: 'EMPDEMO0003',
      name: '销售代表',
      username: 'sales.demo',
      email: 'sales@test.com',
      phone: '13800000002',
      departmentCode: 'SALES',
      position: '客户经理',
      roleCode: 'SALES',
      gender: '女',
      status: '在职'
    }
  },
  {
    user: {
      username: 'finance.demo',
      email: 'finance@test.com',
      name: '财务专员',
      role: 'analyst'
    },
    employee: {
      employeeNumber: 'EMPDEMO0004',
      name: '财务专员',
      username: 'finance.demo',
      email: 'finance@test.com',
      phone: '13800000003',
      departmentCode: 'FINANCE',
      position: '财务专员',
      roleCode: 'FINANCE',
      gender: '女',
      status: '在职'
    }
  }
];

async function upsertDepartment(definition) {
  const existing = await Department.findOne({ code: definition.code });
  if (existing) {
    Object.assign(existing, definition);
    await existing.save();
    return existing;
  }

  const department = new Department(definition);
  await department.save();
  return department;
}

async function upsertRole(definition) {
  const existing = await Role.findOne({ code: definition.code });
  if (existing) {
    Object.assign(existing, definition);
    await existing.save();
    return existing;
  }

  const role = new Role(definition);
  await role.save();
  return role;
}

async function upsertEmployee(profile, departmentsMap, rolesMap) {
  const department = departmentsMap[profile.departmentCode];
  const role = rolesMap[profile.roleCode];
  const payload = {
    employeeNumber: profile.employeeNumber,
    name: profile.name,
    username: profile.username,
    email: profile.email,
    phone: profile.phone,
    departmentId: department?._id,
    departmentName: department?.name,
    position: profile.position,
    roleId: role?._id,
    roleName: role?.name,
    gender: profile.gender,
    status: profile.status
  };

  const existing = await Employee.findOne({
    $or: [{ email: profile.email }, { username: profile.username }]
  });
  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return existing;
  }

  const employee = new Employee(payload);
  await employee.save();
  return employee;
}

async function upsertUser(profile, employee) {
  const existing = await User.findOne({ email: profile.email });
  if (existing) {
    existing.username = profile.username;
    existing.name = profile.name;
    existing.role = profile.role;
    existing.department = employee.departmentName;
    existing.employeeId = employee._id;
    existing.password = DEMO_PASSWORD;
    await existing.save();
    return existing;
  }

  const user = new User({
    ...profile,
    password: DEMO_PASSWORD,
    department: employee.departmentName,
    employeeId: employee._id
  });
  await user.save();
  return user;
}

async function ensureDemoApproval(salesEmployee, managerEmployee, financeEmployee) {
  const existing = await Approval.findOne({ title: '演示请款审批 - 销售代表' });
  if (existing) {
    return existing;
  }

  const approval = new Approval({
    approvalNumber: `FINDEMO${new Date().getFullYear()}001`,
    type: '财务',
    subType: '付款申请',
    title: '演示请款审批 - 销售代表',
    content: '答辩演示用审批单，展示销售发起、经理审批、财务抄送的多角色协作流程。',
    amount: 12800,
    applicantId: salesEmployee._id,
    applicantName: salesEmployee.name,
    applicantDepartment: salesEmployee.departmentName,
    applicantPosition: salesEmployee.position,
    status: '待审批',
    urgency: '紧急',
    approvalFlow: [
      {
        nodeId: 1,
        nodeName: '直属经理审批',
        approverId: managerEmployee._id,
        approverName: managerEmployee.name,
        approverPosition: managerEmployee.position,
        action: '待审批',
        isRequired: true
      }
    ],
    ccList: [
      {
        employeeId: financeEmployee._id,
        employeeName: financeEmployee.name,
        readStatus: false
      }
    ]
  });

  await approval.save();
  return approval;
}

async function refreshDepartmentCounts() {
  const allDepartments = await Department.find({});
  for (const department of allDepartments) {
    const employeeCount = await Employee.countDocuments({ departmentId: department._id });
    department.employeeCount = employeeCount;
    await department.save();
  }
}

async function createDemoUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB 连接成功');

    const departmentDocs = {};
    for (const definition of departments) {
      const department = await upsertDepartment(definition);
      departmentDocs[definition.code] = department;
    }

    const roleDocs = {};
    for (const definition of roles) {
      const role = await upsertRole(definition);
      roleDocs[definition.code] = role;
    }

    const employees = {};
    for (const profile of demoProfiles) {
      const employee = await upsertEmployee(profile.employee, departmentDocs, roleDocs);
      employees[profile.user.email] = employee;
      await upsertUser(profile.user, employee);
    }

    await refreshDepartmentCounts();

    await ensureDemoApproval(
      employees['sales@test.com'],
      employees['manager@test.com'],
      employees['finance@test.com']
    );

    console.log('演示账号准备完成:');
    for (const profile of demoProfiles) {
      console.log(`- ${profile.user.name}: ${profile.user.email} / ${DEMO_PASSWORD}`);
    }
  } catch (error) {
    console.error('创建演示账号失败:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createDemoUsers();
