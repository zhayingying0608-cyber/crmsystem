const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Role = require('../models/Role');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');

// 生成员工编号
const generateEmployeeNumber = async () => {
    const date = new Date();
    const prefix = `EMP${date.getFullYear()}`;
    const count = await Employee.countDocuments({
        employeeNumber: { $regex: `^${prefix}` }
    });
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// 获取员工统计（必须在 /:id 之前）
router.get('/stats/overview', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const total = await Employee.countDocuments();
        const byStatus = await Employee.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);
        const byDepartment = await Employee.aggregate([
            { $group: { _id: '$departmentName', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);
        const byGender = await Employee.aggregate([
            { $group: { _id: '$gender', count: { $sum: 1 } } }
        ]);

        res.json({
            total,
            byStatus,
            byDepartment,
            byGender
        });
    } catch (error) {
        res.status(500).json({ message: '获取统计失败', error: error.message });
    }
});

// 获取所有员工（支持分页和搜索）
router.get('/', auth, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', departmentId = '', status = '' } = req.query;
        const isLookupOnly = !search && !departmentId && status === '在职';
        const canReadEmployees = ['admin', 'manager', 'analyst'].includes(req.user?.role);
        const canUseEmployeeLookup = ['admin', 'manager', 'sales', 'analyst'].includes(req.user?.role);

        if ((isLookupOnly && !canUseEmployeeLookup) || (!isLookupOnly && !canReadEmployees)) {
            return res.status(403).json({ message: '无权限执行此操作' });
        }

        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { employeeNumber: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }
        if (departmentId) query.departmentId = departmentId;
        if (status) query.status = status;

        const employees = await Employee.find(query)
            .populate('departmentId', 'name code')
            .populate('roleId', 'name code')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Employee.countDocuments(query);

        res.json({
            employees,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取员工列表失败', error: error.message });
    }
});

// 批量删除员工
router.delete('/batch/delete', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的员工' });
        }

        // 获取要删除的员工信息以更新部门数量
        const employees = await Employee.find({ _id: { $in: ids } });
        const departmentCounts = {};
        employees.forEach(emp => {
            if (emp.departmentId) {
                const deptId = emp.departmentId.toString();
                departmentCounts[deptId] = (departmentCounts[deptId] || 0) + 1;
            }
        });

        const result = await Employee.deleteMany({ _id: { $in: ids } });

        // 更新部门员工数量
        for (const [deptId, count] of Object.entries(departmentCounts)) {
            await Department.findByIdAndUpdate(deptId, { $inc: { employeeCount: -count } });
        }

        res.json({ message: `成功删除 ${result.deletedCount} 名员工`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

// 获取单个员工详情
router.get('/:id', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id)
            .populate('departmentId', 'name code managerId')
            .populate('roleId', 'name code permissions');
        if (!employee) {
            return res.status(404).json({ message: '员工不存在' });
        }
        res.json({ employee });
    } catch (error) {
        res.status(500).json({ message: '获取员工详情失败', error: error.message });
    }
});

// 创建员工
router.post('/', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const employeeNumber = await generateEmployeeNumber();
        const employee = new Employee({
            ...req.body,
            employeeNumber
        });
        await employee.save();

        // 更新部门员工数量
        if (employee.departmentId) {
            await Department.findByIdAndUpdate(
                employee.departmentId,
                { $inc: { employeeCount: 1 } }
            );
        }

        res.status(201).json({ message: '员工创建成功', employee });
    } catch (error) {
        res.status(400).json({ message: '创建员工失败', error: error.message });
    }
});

// 更新员工
router.put('/:id', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const oldEmployee = await Employee.findById(req.params.id);
        if (!oldEmployee) {
            return res.status(404).json({ message: '员工不存在' });
        }

        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        // 如果部门变更，更新部门员工数量
        if (req.body.departmentId && oldEmployee.departmentId?.toString() !== req.body.departmentId) {
            if (oldEmployee.departmentId) {
                await Department.findByIdAndUpdate(
                    oldEmployee.departmentId,
                    { $inc: { employeeCount: -1 } }
                );
            }
            await Department.findByIdAndUpdate(
                req.body.departmentId,
                { $inc: { employeeCount: 1 } }
            );
        }

        res.json({ message: '员工更新成功', employee });
    } catch (error) {
        res.status(400).json({ message: '更新员工失败', error: error.message });
    }
});

// 删除员工
router.delete('/:id', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const employee = await Employee.findByIdAndDelete(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: '员工不存在' });
        }

        // 更新部门员工数量
        if (employee.departmentId) {
            await Department.findByIdAndUpdate(
                employee.departmentId,
                { $inc: { employeeCount: -1 } }
            );
        }

        res.json({ message: '员工删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除员工失败', error: error.message });
    }
});

module.exports = router;
