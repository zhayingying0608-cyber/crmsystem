const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const Employee = require('../models/Employee');
const auth = require('../middleware/auth');

// 获取所有部门（支持分页和搜索）
router.get('/', auth, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = '' } = req.query;
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { code: { $regex: search, $options: 'i' } }
            ];
        }
        if (status) query.status = status;

        const departments = await Department.find(query)
            .populate('parentId', 'name code')
            .populate('managerId', 'name employeeNumber')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Department.countDocuments(query);

        res.json({
            departments,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取部门列表失败', error: error.message });
    }
});

// 获取部门树形结构
router.get('/tree', auth, async (req, res) => {
    try {
        const departments = await Department.find({ status: '正常' })
            .populate('managerId', 'name employeeNumber')
            .sort({ level: 1, createdAt: 1 });

        // 构建树形结构
        const buildTree = (parentId = null) => {
            return departments
                .filter(dept => {
                    if (parentId === null) return dept.parentId === null || dept.parentId === undefined;
                    return dept.parentId && dept.parentId.toString() === parentId.toString();
                })
                .map(dept => ({
                    ...dept.toObject(),
                    children: buildTree(dept._id)
                }));
        };

        const tree = buildTree();
        res.json({ tree });
    } catch (error) {
        res.status(500).json({ message: '获取部门树失败', error: error.message });
    }
});

// 获取单个部门详情
router.get('/:id', auth, async (req, res) => {
    try {
        const department = await Department.findById(req.params.id)
            .populate('parentId', 'name code')
            .populate('managerId', 'name employeeNumber email phone');
        if (!department) {
            return res.status(404).json({ message: '部门不存在' });
        }
        res.json({ department });
    } catch (error) {
        res.status(500).json({ message: '获取部门详情失败', error: error.message });
    }
});

// 创建部门
router.post('/', auth, async (req, res) => {
    try {
        const department = new Department(req.body);
        await department.save();
        res.status(201).json({ message: '部门创建成功', department });
    } catch (error) {
        res.status(400).json({ message: '创建部门失败', error: error.message });
    }
});

// 更新部门
router.put('/:id', auth, async (req, res) => {
    try {
        const department = await Department.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!department) {
            return res.status(404).json({ message: '部门不存在' });
        }

        // 更新员工的部门名称
        if (req.body.name) {
            await Employee.updateMany(
                { departmentId: req.params.id },
                { departmentName: req.body.name }
            );
        }

        res.json({ message: '部门更新成功', department });
    } catch (error) {
        res.status(400).json({ message: '更新部门失败', error: error.message });
    }
});

// 删除部门
router.delete('/:id', auth, async (req, res) => {
    try {
        // 检查是否有子部门
        const hasChildren = await Department.countDocuments({ parentId: req.params.id });
        if (hasChildren > 0) {
            return res.status(400).json({ message: '该部门下有子部门，无法删除' });
        }

        // 检查是否有员工
        const hasEmployees = await Employee.countDocuments({ departmentId: req.params.id });
        if (hasEmployees > 0) {
            return res.status(400).json({ message: '该部门下有员工，无法删除' });
        }

        const department = await Department.findByIdAndDelete(req.params.id);
        if (!department) {
            return res.status(404).json({ message: '部门不存在' });
        }
        res.json({ message: '部门删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除部门失败', error: error.message });
    }
});

// 批量删除部门
router.delete('/batch/delete', auth, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的部门' });
        }

        // 检查是否有子部门或员工
        for (const id of ids) {
            const hasChildren = await Department.countDocuments({ parentId: id });
            const hasEmployees = await Employee.countDocuments({ departmentId: id });
            if (hasChildren > 0 || hasEmployees > 0) {
                return res.status(400).json({ message: '部分部门下有子部门或员工，无法删除' });
            }
        }

        const result = await Department.deleteMany({ _id: { $in: ids } });
        res.json({ message: `成功删除 ${result.deletedCount} 个部门`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

module.exports = router;
