const Customer = require('../models/Customer');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Opportunity = require('../models/Opportunity');
const Employee = require('../models/Employee');

// DeepSeek Function Calling 工具定义
const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'queryCustomers',
      description: '查询CRM系统中的客户信息，支持按名称、类型、行业、等级等条件筛选',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: '客户名称（模糊搜索）' },
          customerType: {
            type: 'string',
            enum: ['企业客户', '个人客户'],
            description: '客户类型'
          },
          industry: { type: 'string', description: '所属行业' },
          level: {
            type: 'string',
            enum: ['A', 'B', 'C', 'D'],
            description: '客户等级：A-重要客户 B-普通客户 C-非优先客户 D-无效客户'
          },
          status: {
            type: 'string',
            enum: ['活跃', '不活跃', '潜在'],
            description: '客户状态'
          },
          limit: { type: 'number', description: '返回数量上限，默认10' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'queryOrders',
      description: '查询订单信息，支持按状态、日期范围、金额等条件筛选',
      parameters: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['待确认', '已确认', '生产中', '已发货', '已完成', '已取消'],
            description: '订单状态'
          },
          customerName: { type: 'string', description: '客户名称（模糊搜索）' },
          startDate: { type: 'string', description: '开始日期，格式 YYYY-MM-DD' },
          endDate: { type: 'string', description: '结束日期，格式 YYYY-MM-DD' },
          minAmount: { type: 'number', description: '最低金额' },
          maxAmount: { type: 'number', description: '最高金额' },
          limit: { type: 'number', description: '返回数量上限，默认10' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'querySalesStats',
      description: '查询销售统计数据，包括总销售额、订单数、客户数等汇总信息',
      parameters: {
        type: 'object',
        properties: {
          period: {
            type: 'string',
            enum: ['today', 'thisWeek', 'thisMonth', 'thisQuarter', 'thisYear'],
            description: '统计周期'
          }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'queryProducts',
      description: '查询产品信息，支持按分类、名称等筛选',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: '产品名称（模糊搜索）' },
          category: {
            type: 'string',
            enum: ['发动机系统', '传动系统', '制动系统', '悬挂系统', '电气系统', '滤清系统', '车身部件', '冷却系统', '排气系统'],
            description: '产品分类'
          },
          status: {
            type: 'string',
            enum: ['在售', '停售', '预售'],
            description: '产品状态'
          },
          limit: { type: 'number', description: '返回数量上限，默认10' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'queryOpportunities',
      description: '查询销售机会信息，支持按阶段、状态等筛选',
      parameters: {
        type: 'object',
        properties: {
          stage: {
            type: 'string',
            enum: ['初步接触', '需求分析', '方案报价', '商务谈判', '合同签署', '已成交', '已丢失'],
            description: '销售阶段'
          },
          customerName: { type: 'string', description: '客户名称（模糊搜索）' },
          minAmount: { type: 'number', description: '最低预计金额' },
          limit: { type: 'number', description: '返回数量上限，默认10' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'queryEmployeePerformance',
      description: '查询员工业绩数据，包括负责的客户数、订单数、销售额',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: '员工姓名（模糊搜索）' },
          departmentName: { type: 'string', description: '部门名称' },
          limit: { type: 'number', description: '返回数量上限，默认10' }
        }
      }
    }
  }
];

// 获取日期范围
function getDateRange(period) {
  const now = new Date();
  let start;

  switch (period) {
    case 'today':
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'thisWeek':
      start = new Date(now);
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      break;
    case 'thisMonth':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'thisQuarter':
      start = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
      break;
    case 'thisYear':
      start = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  return { start, end: now };
}

// 工具执行函数
const toolExecutors = {
  async queryCustomers(args) {
    const query = {};
    if (args.name) query.name = new RegExp(args.name, 'i');
    if (args.customerType) query.customerType = args.customerType;
    if (args.industry) query.industry = new RegExp(args.industry, 'i');
    if (args.level) query.level = args.level;
    if (args.status) query.status = args.status;

    const limit = args.limit || 10;
    const customers = await Customer.find(query)
      .select('name customerType industry level status contactPerson phone email address source')
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();

    const total = await Customer.countDocuments(query);
    return { total, data: customers };
  },

  async queryOrders(args) {
    const query = {};
    if (args.status) query.status = args.status;
    if (args.customerName) query.customerName = new RegExp(args.customerName, 'i');
    if (args.startDate || args.endDate) {
      query.orderDate = {};
      if (args.startDate) query.orderDate.$gte = new Date(args.startDate);
      if (args.endDate) query.orderDate.$lte = new Date(args.endDate);
    }
    if (args.minAmount || args.maxAmount) {
      query.totalAmount = {};
      if (args.minAmount) query.totalAmount.$gte = args.minAmount;
      if (args.maxAmount) query.totalAmount.$lte = args.maxAmount;
    }

    const limit = args.limit || 10;
    const orders = await Order.find(query)
      .select('orderNumber customerName totalAmount status orderDate deliveryDate')
      .sort({ orderDate: -1 })
      .limit(limit)
      .lean();

    const total = await Order.countDocuments(query);
    return { total, data: orders };
  },

  async querySalesStats(args) {
    const { start, end } = getDateRange(args.period);

    const [orderStats, customerStats, opportunityStats] = await Promise.all([
      Order.aggregate([
        { $match: { orderDate: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$totalAmount' },
            orderCount: { $sum: 1 },
            avgAmount: { $avg: '$totalAmount' },
            completedOrders: {
              $sum: { $cond: [{ $eq: ['$status', '已完成'] }, 1, 0] }
            }
          }
        }
      ]),
      Customer.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: null,
            newCustomers: { $sum: 1 }
          }
        }
      ]),
      Opportunity.aggregate([
        { $match: { createdAt: { $gte: start, $lte: end } } },
        {
          $group: {
            _id: '$stage',
            count: { $sum: 1 },
            totalAmount: { $sum: '$expectedAmount' }
          }
        }
      ])
    ]);

    const totalCustomers = await Customer.countDocuments();
    const activeCustomers = await Customer.countDocuments({ status: '活跃' });

    return {
      period: args.period || 'thisMonth',
      orders: orderStats[0] || { totalAmount: 0, orderCount: 0, avgAmount: 0, completedOrders: 0 },
      customers: {
        total: totalCustomers,
        active: activeCustomers,
        new: customerStats[0]?.newCustomers || 0
      },
      opportunities: opportunityStats
    };
  },

  async queryProducts(args) {
    const query = {};
    if (args.name) query.name = new RegExp(args.name, 'i');
    if (args.category) query.category = args.category;
    if (args.status) query.status = args.status;

    const limit = args.limit || 10;
    const products = await Product.find(query)
      .select('name category price unit status stock specifications')
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();

    const total = await Product.countDocuments(query);
    return { total, data: products };
  },

  async queryOpportunities(args) {
    const query = {};
    if (args.stage) query.stage = args.stage;
    if (args.customerName) query.customerName = new RegExp(args.customerName, 'i');
    if (args.minAmount) query.expectedAmount = { $gte: args.minAmount };

    const limit = args.limit || 10;
    const opportunities = await Opportunity.find(query)
      .select('name customerName stage expectedAmount probability expectedCloseDate salesPersonName')
      .sort({ updatedAt: -1 })
      .limit(limit)
      .lean();

    const total = await Opportunity.countDocuments(query);
    return { total, data: opportunities };
  },

  async queryEmployeePerformance(args) {
    const query = {};
    if (args.name) query.name = new RegExp(args.name, 'i');
    if (args.departmentName) query.departmentName = new RegExp(args.departmentName, 'i');

    const limit = args.limit || 10;
    const employees = await Employee.find(query)
      .select('name departmentName position phone email')
      .limit(limit)
      .lean();

    const performanceData = await Promise.all(
      employees.map(async (emp) => {
        const [customerCount, orderData] = await Promise.all([
          Customer.countDocuments({ salesPersonName: emp.name }),
          Order.aggregate([
            { $match: { salesPersonName: emp.name } },
            {
              $group: {
                _id: null,
                totalAmount: { $sum: '$totalAmount' },
                orderCount: { $sum: 1 }
              }
            }
          ])
        ]);

        return {
          ...emp,
          customerCount,
          orderCount: orderData[0]?.orderCount || 0,
          totalSales: orderData[0]?.totalAmount || 0
        };
      })
    );

    return { total: performanceData.length, data: performanceData };
  }
};

async function executeToolCall(name, args) {
  const executor = toolExecutors[name];
  if (!executor) {
    throw new Error(`Unknown tool: ${name}`);
  }
  return await executor(args);
}

module.exports = { toolDefinitions, executeToolCall };
