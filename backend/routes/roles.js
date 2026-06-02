const express = require('express');
const router = express.Router();
const Role = require('../models/Role');
const Employee = require('../models/Employee');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');

// 获取所有角色（支持分页和搜索）
router.get('/', auth, requireRoles('admin'), async (req, res) => {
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

        const roles = await Role.find(query)
            .sort({ level: 1, createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Role.countDocuments(query);

        res.json({
            roles,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取角色列表失败', error: error.message });
    }
});

// 获取所有启用的角色（用于下拉选择）
router.get('/active/list', auth, requireRoles('admin', 'manager'), async (req, res) => {
    try {
        const roles = await Role.find({ status: '启用' })
            .select('name code level')
            .sort({ level: 1 });
        res.json({ roles });
    } catch (error) {
        res.status(500).json({ message: '获取角色列表失败', error: error.message });
    }
});

// 批量删除角色
router.delete('/batch/delete', auth, requireRoles('admin'), async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的角色' });
        }

        // 检查是否包含系统角色或有员工使用
        for (const id of ids) {
            const role = await Role.findById(id);
            if (role && role.isSystem) {
                return res.status(403).json({ message: '不能删除系统角色' });
            }
            const hasEmployees = await Employee.countDocuments({ roleId: id });
            if (hasEmployees > 0) {
                return res.status(400).json({ message: '部分角色下有员工，无法删除' });
            }
        }

        const result = await Role.deleteMany({ _id: { $in: ids } });
        res.json({ message: `成功删除 ${result.deletedCount} 个角色`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

// 获取单个角色详情
router.get('/:id', auth, requireRoles('admin'), async (req, res) => {
    try {
        const role = await Role.findById(req.params.id);
        if (!role) {
            return res.status(404).json({ message: '角色不存在' });
        }
        res.json({ role });
    } catch (error) {
        res.status(500).json({ message: '获取角色详情失败', error: error.message });
    }
});

// 创建角色
router.post('/', auth, requireRoles('admin'), async (req, res) => {
    try {
        const role = new Role(req.body);
        await role.save();
        res.status(201).json({ message: '角色创建成功', role });
    } catch (error) {
        res.status(400).json({ message: '创建角色失败', error: error.message });
    }
});

// 更新角色
router.put('/:id', auth, requireRoles('admin'), async (req, res) => {
    try {
        const role = await Role.findById(req.params.id);
        if (!role) {
            return res.status(404).json({ message: '角色不存在' });
        }

        // 系统角色不允许修改某些字段
        if (role.isSystem && (req.body.code || req.body.isSystem !== undefined)) {
            return res.status(403).json({ message: '系统角色不允许修改编码和系统标识' });
        }

        const updatedRole = await Role.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        // 更新员工的角色名称
        if (req.body.name) {
            await Employee.updateMany(
                { roleId: req.params.id },
                { roleName: req.body.name }
            );
        }

        res.json({ message: '角色更新成功', role: updatedRole });
    } catch (error) {
        res.status(400).json({ message: '更新角色失败', error: error.message });
    }
});

// 删除角色
router.delete('/:id', auth, requireRoles('admin'), async (req, res) => {
    try {
        const role = await Role.findById(req.params.id);
        if (!role) {
            return res.status(404).json({ message: '角色不存在' });
        }

        // 系统角色不允许删除
        if (role.isSystem) {
            return res.status(403).json({ message: '系统角色不允许删除' });
        }

        // 检查是否有员工使用该角色
        const hasEmployees = await Employee.countDocuments({ roleId: req.params.id });
        if (hasEmployees > 0) {
            return res.status(400).json({ message: '该角色下有员工，无法删除' });
        }

        await Role.findByIdAndDelete(req.params.id);
        res.json({ message: '角色删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除角色失败', error: error.message });
    }
});

module.exports = router;
