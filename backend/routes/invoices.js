const express = require('express');
const router = express.Router();
const Invoice = require('../models/Invoice');
const Order = require('../models/Order');
const Contract = require('../models/Contract');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');

// 生成发票编号
const generateInvoiceNumber = async () => {
    const date = new Date();
    const prefix = `INV${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    const count = await Invoice.countDocuments({
        invoiceNumber: { $regex: `^${prefix}` }
    });
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// 获取所有发票（支持分页和搜索）
router.get('/', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = '', type = '' } = req.query;
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { invoiceNumber: { $regex: search, $options: 'i' } },
                { customerName: { $regex: search, $options: 'i' } }
            ];
        }
        if (status) query.status = status;
        if (type) query.type = type;

        const invoices = await Invoice.find(query)
            .populate('customerId', 'name company')
            .populate('orderId', 'orderNumber')
            .populate('contractId', 'contractNumber')
            .populate('createdBy', 'name username')
            .sort({ issueDate: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Invoice.countDocuments(query);

        res.json({
            invoices,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取发票列表失败', error: error.message });
    }
});

// 获取发票统计（必须在 /:id 之前）
router.get('/stats/overview', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const total = await Invoice.countDocuments();
        const totalAmount = await Invoice.aggregate([
            { $match: { status: { $in: ['已开具', '已发送'] } } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } }
        ]);
        const byStatus = await Invoice.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } }
        ]);
        const byType = await Invoice.aggregate([
            { $group: { _id: '$type', count: { $sum: 1 }, amount: { $sum: '$totalAmount' } } }
        ]);

        res.json({
            total,
            totalAmount: totalAmount.length > 0 ? totalAmount[0].total : 0,
            byStatus,
            byType
        });
    } catch (error) {
        res.status(500).json({ message: '获取统计失败', error: error.message });
    }
});

// 批量删除发票
router.delete('/batch/delete', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的发票' });
        }

        const result = await Invoice.deleteMany({ _id: { $in: ids } });
        res.json({ message: `成功删除 ${result.deletedCount} 张发票`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

// 获取单个发票详情
router.get('/:id', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const invoice = await Invoice.findById(req.params.id)
            .populate('customerId', 'name company email phone')
            .populate('orderId', 'orderNumber totalAmount')
            .populate('contractId', 'contractNumber amount')
            .populate('createdBy', 'name username');
        if (!invoice) {
            return res.status(404).json({ message: '发票不存在' });
        }
        res.json({ invoice });
    } catch (error) {
        res.status(500).json({ message: '获取发票详情失败', error: error.message });
    }
});

// 创建发票
router.post('/', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const invoiceNumber = await generateInvoiceNumber();
        const invoice = new Invoice({
            ...req.body,
            invoiceNumber,
            createdBy: req.user.userId
        });
        await invoice.save();
        res.status(201).json({ message: '发票创建成功', invoice });
    } catch (error) {
        res.status(400).json({ message: '创建发票失败', error: error.message });
    }
});

// 更新发票
router.put('/:id', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const invoice = await Invoice.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!invoice) {
            return res.status(404).json({ message: '发票不存在' });
        }
        res.json({ message: '发票更新成功', invoice });
    } catch (error) {
        res.status(400).json({ message: '更新发票失败', error: error.message });
    }
});

// 删除发票
router.delete('/:id', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const invoice = await Invoice.findByIdAndDelete(req.params.id);
        if (!invoice) {
            return res.status(404).json({ message: '发票不存在' });
        }
        res.json({ message: '发票删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除发票失败', error: error.message });
    }
});

module.exports = router;
