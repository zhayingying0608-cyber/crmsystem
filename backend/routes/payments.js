const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Contract = require('../models/Contract');
const auth = require('../middleware/auth');
const requireRoles = require('../middleware/requireRoles');

// 生成回款编号
const generatePaymentNumber = async () => {
    const date = new Date();
    const prefix = `PAY${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    const count = await Payment.countDocuments({
        paymentNumber: { $regex: `^${prefix}` }
    });
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// 获取所有回款记录（支持分页和搜索）
router.get('/', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = '', paymentMethod = '' } = req.query;
        const skip = (page - 1) * limit;

        const query = {};
        if (search) {
            query.$or = [
                { paymentNumber: { $regex: search, $options: 'i' } },
                { customerName: { $regex: search, $options: 'i' } },
                { transactionNumber: { $regex: search, $options: 'i' } }
            ];
        }
        if (status) query.status = status;
        if (paymentMethod) query.paymentMethod = paymentMethod;

        const payments = await Payment.find(query)
            .populate('customerId', 'name company')
            .populate('orderId', 'orderNumber')
            .populate('contractId', 'contractNumber')
            .populate('createdBy', 'name username')
            .sort({ paymentDate: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Payment.countDocuments(query);

        res.json({
            payments,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取回款记录失败', error: error.message });
    }
});

// 获取回款统计（必须在 /:id 之前）
router.get('/stats/overview', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const total = await Payment.countDocuments();
        const totalAmount = await Payment.aggregate([
            { $match: { status: { $in: ['已确认', '已完成'] } } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const byStatus = await Payment.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } }
        ]);
        const byMethod = await Payment.aggregate([
            { $group: { _id: '$paymentMethod', count: { $sum: 1 }, amount: { $sum: '$amount' } } }
        ]);

        res.json({
            total,
            totalAmount: totalAmount.length > 0 ? totalAmount[0].total : 0,
            byStatus,
            byMethod
        });
    } catch (error) {
        res.status(500).json({ message: '获取统计失败', error: error.message });
    }
});

// 批量删除回款记录
router.delete('/batch/delete', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的回款记录' });
        }

        const result = await Payment.deleteMany({ _id: { $in: ids } });
        res.json({ message: `成功删除 ${result.deletedCount} 条回款记录`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

// 获取单个回款详情
router.get('/:id', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const payment = await Payment.findById(req.params.id)
            .populate('customerId', 'name company email phone')
            .populate('orderId', 'orderNumber totalAmount')
            .populate('contractId', 'contractNumber amount')
            .populate('createdBy', 'name username');
        if (!payment) {
            return res.status(404).json({ message: '回款记录不存在' });
        }
        res.json({ payment });
    } catch (error) {
        res.status(500).json({ message: '获取回款详情失败', error: error.message });
    }
});

// 创建回款记录
router.post('/', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const paymentNumber = await generatePaymentNumber();
        const payment = new Payment({
            ...req.body,
            paymentNumber,
            createdBy: req.user.userId
        });
        await payment.save();

        // 更新订单付款状态
        if (payment.orderId) {
            const order = await Order.findById(payment.orderId);
            if (order) {
                const totalPayments = await Payment.aggregate([
                    { $match: { orderId: order._id, status: { $in: ['已确认', '已完成'] } } },
                    { $group: { _id: null, total: { $sum: '$amount' } } }
                ]);
                const paidAmount = totalPayments.length > 0 ? totalPayments[0].total : 0;

                if (paidAmount >= order.totalAmount) {
                    order.paymentStatus = '已付款';
                } else if (paidAmount > 0) {
                    order.paymentStatus = '部分付款';
                }
                await order.save();
            }
        }

        res.status(201).json({ message: '回款记录创建成功', payment });
    } catch (error) {
        res.status(400).json({ message: '创建回款记录失败', error: error.message });
    }
});

// 更新回款记录
router.put('/:id', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const payment = await Payment.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );
        if (!payment) {
            return res.status(404).json({ message: '回款记录不存在' });
        }
        res.json({ message: '回款记录更新成功', payment });
    } catch (error) {
        res.status(400).json({ message: '更新回款记录失败', error: error.message });
    }
});

// 删除回款记录
router.delete('/:id', auth, requireRoles('admin', 'manager', 'analyst'), async (req, res) => {
    try {
        const payment = await Payment.findByIdAndDelete(req.params.id);
        if (!payment) {
            return res.status(404).json({ message: '回款记录不存在' });
        }
        res.json({ message: '回款记录删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除回款记录失败', error: error.message });
    }
});

module.exports = router;
