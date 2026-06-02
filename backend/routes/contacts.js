const express = require('express');
const router = express.Router();
const Contact = require('../models/Contact');
const Customer = require('../models/Customer');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');

// 获取所有联系人（支持分页和搜索）
router.get('/', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', customerId = '' } = req.query;
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        if (customerId) query.customerId = customerId;

        const contacts = await Contact.find(query)
            .populate('customerId', 'name company')
            .sort({ updatedAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Contact.countDocuments(query);

        res.json({
            contacts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取联系人列表失败', error: error.message });
    }
});

// 批量删除联系人
router.delete('/batch/delete', auth, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的联系人' });
        }

        const result = await Contact.deleteMany({ _id: { $in: ids } });
        res.json({ message: `成功删除 ${result.deletedCount} 个联系人`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

// 获取单个联系人详情
router.get('/:id', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
    try {
        const contact = await Contact.findById(req.params.id)
            .populate('customerId', 'name company email phone');
        if (!contact) {
            return res.status(404).json({ message: '联系人不存在' });
        }
        res.json({ contact });
    } catch (error) {
        res.status(500).json({ message: '获取联系人详情失败', error: error.message });
    }
});

// 创建联系人
router.post('/', auth, async (req, res) => {
    try {
        const contact = new Contact(req.body);
        await contact.save();
        res.status(201).json({ message: '联系人创建成功', contact });
    } catch (error) {
        res.status(400).json({ message: '创建联系人失败', error: error.message });
    }
});

// 更新联系人
router.put('/:id', auth, async (req, res) => {
    try {
        const contact = await Contact.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!contact) {
            return res.status(404).json({ message: '联系人不存在' });
        }
        res.json({ message: '联系人更新成功', contact });
    } catch (error) {
        res.status(400).json({ message: '更新联系人失败', error: error.message });
    }
});

// 删除联系人
router.delete('/:id', auth, async (req, res) => {
    try {
        const contact = await Contact.findByIdAndDelete(req.params.id);
        if (!contact) {
            return res.status(404).json({ message: '联系人不存在' });
        }
        res.json({ message: '联系人删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除联系人失败', error: error.message });
    }
});

module.exports = router;
