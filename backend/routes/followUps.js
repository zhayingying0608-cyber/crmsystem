const express = require('express');
const router = express.Router();
const FollowUp = require('../models/FollowUp');
const Customer = require('../models/Customer');
const Contact = require('../models/Contact');
const User = require('../models/User');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');

// 获取跟进统计（必须在 /:id 之前）
router.get('/stats/overview', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
    try {
        const total = await FollowUp.countDocuments();
        const byType = await FollowUp.aggregate([
            { $group: { _id: '$type', count: { $sum: 1 } } }
        ]);
        const byStatus = await FollowUp.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);
        const byResult = await FollowUp.aggregate([
            { $group: { _id: '$result', count: { $sum: 1 } } }
        ]);

        res.json({
            total,
            byType,
            byStatus,
            byResult
        });
    } catch (error) {
        res.status(500).json({ message: '获取统计失败', error: error.message });
    }
});

// 获取所有跟进记录（支持分页和搜索）
router.get('/', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', customerId = '', type = '', status = '' } = req.query;
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { subject: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } },
                { customerName: { $regex: search, $options: 'i' } }
            ];
        }
        if (customerId) query.customerId = customerId;
        if (type) query.type = type;
        if (status) query.status = status;

        const followUps = await FollowUp.find(query)
            .populate('customerId', 'name company')
            .populate('contactId', 'name phone')
            .populate('userId', 'name username')
            .sort({ followUpDate: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await FollowUp.countDocuments(query);

        res.json({
            followUps,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取跟进记录失败', error: error.message });
    }
});

// 批量删除跟进记录
router.delete('/batch/delete', auth, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的跟进记录' });
        }

        const result = await FollowUp.deleteMany({ _id: { $in: ids } });
        res.json({ message: `成功删除 ${result.deletedCount} 条跟进记录`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

// 获取单个跟进记录详情
router.get('/:id', auth, requireRoles('admin', 'manager', 'sales', 'analyst'), async (req, res) => {
    try {
        const followUp = await FollowUp.findById(req.params.id)
            .populate('customerId', 'name company email phone')
            .populate('contactId', 'name phone email')
            .populate('userId', 'name username');
        if (!followUp) {
            return res.status(404).json({ message: '跟进记录不存在' });
        }
        res.json({ followUp });
    } catch (error) {
        res.status(500).json({ message: '获取跟进记录详情失败', error: error.message });
    }
});

// 创建跟进记录
router.post('/', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('name username');
        if (!user) {
            return res.status(404).json({ message: '当前用户不存在' });
        }

        const followUp = new FollowUp({
            ...req.body,
            userId: req.user.userId,
            userName: user.name || user.username
        });
        await followUp.save();
        res.status(201).json({ message: '跟进记录创建成功', followUp });
    } catch (error) {
        res.status(400).json({ message: '创建跟进记录失败', error: error.message });
    }
});

// 更新跟进记录
router.put('/:id', auth, async (req, res) => {
    try {
        const followUp = await FollowUp.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!followUp) {
            return res.status(404).json({ message: '跟进记录不存在' });
        }
        res.json({ message: '跟进记录更新成功', followUp });
    } catch (error) {
        res.status(400).json({ message: '更新跟进记录失败', error: error.message });
    }
});

// 删除跟进记录
router.delete('/:id', auth, async (req, res) => {
    try {
        const followUp = await FollowUp.findByIdAndDelete(req.params.id);
        if (!followUp) {
            return res.status(404).json({ message: '跟进记录不存在' });
        }
        res.json({ message: '跟进记录删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除跟进记录失败', error: error.message });
    }
});

module.exports = router;
