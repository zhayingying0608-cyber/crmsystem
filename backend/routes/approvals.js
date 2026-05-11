const express = require('express');
const router = express.Router();
const Approval = require('../models/Approval');
const Employee = require('../models/Employee');
const auth = require('../middleware/auth');

// 生成审批编号
const generateApprovalNumber = async (type) => {
    const date = new Date();
    const typePrefix = {
        '人事': 'HR',
        '考勤': 'ATT',
        '财务': 'FIN',
        '行政': 'ADM'
    };
    const prefix = `${typePrefix[type]}${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    const count = await Approval.countDocuments({
        approvalNumber: { $regex: `^${prefix}` }
    });
    return `${prefix}${String(count + 1).padStart(4, '0')}`;
};

// 获取审批统计（必须在 /:id 之前）
router.get('/stats/overview', auth, async (req, res) => {
    try {
        const userId = req.user.userId;

        // 我发起的
        const myApprovals = await Approval.countDocuments({ applicantId: userId });

        // 待我审批
        const pendingApprovals = await Approval.countDocuments({
            'approvalFlow.approverId': userId,
            'approvalFlow.action': '待审批',
            status: { $in: ['待审批', '审批中'] }
        });

        // 我已审批
        const approvedByMe = await Approval.countDocuments({
            'approvalFlow.approverId': userId,
            'approvalFlow.action': { $in: ['同意', '驳回'] }
        });

        // 抄送我的
        const ccToMe = await Approval.countDocuments({
            'ccList.employeeId': userId
        });

        // 按类型统计
        const byType = await Approval.aggregate([
            { $group: { _id: '$type', count: { $sum: 1 } } }
        ]);

        // 按状态统计
        const byStatus = await Approval.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);

        res.json({
            myApprovals,
            pendingApprovals,
            approvedByMe,
            ccToMe,
            byType,
            byStatus
        });
    } catch (error) {
        res.status(500).json({ message: '获取统计失败', error: error.message });
    }
});

// 获取审批子类型列表
router.get('/subtypes/:type', auth, async (req, res) => {
    const subTypes = {
        '人事': ['入职申请', '离职申请', '转正申请', '调岗申请', '加薪申请'],
        '考勤': ['请假申请', '加班申请', '出差申请', '外出申请', '补卡申请'],
        '财务': ['报销申请', '借款申请', '付款申请', '发票申请', '预算申请'],
        '行政': ['用品申请', '资产申请', '会议室申请', '用车申请', '印章申请']
    };

    res.json({ subTypes: subTypes[req.params.type] || [] });
});

// 获取所有审批（支持分页和筛选）
router.get('/', auth, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10,
            search = '',
            type = '',
            status = '',
            subType = '',
            urgency = '',
            view = 'all' // all: 全部, my: 我发起的, pending: 待我审批, approved: 我已审批, cc: 抄送我的
        } = req.query;
        const skip = (page - 1) * limit;
        const userId = req.user.userId;

        let query = {};

        // 根据视图类型筛选
        if (view === 'my') {
            query.applicantId = userId;
        } else if (view === 'pending') {
            query.approvalFlow = { $elemMatch: { approverId: userId, action: '待审批' } };
            query.status = { $in: ['待审批', '审批中'] };
        } else if (view === 'approved') {
            query['approvalFlow.approverId'] = userId;
            query['approvalFlow.action'] = { $in: ['同意', '驳回'] };
        } else if (view === 'cc') {
            query['ccList.employeeId'] = userId;
        }

        // 搜索
        if (search) {
            query.$or = [
                { approvalNumber: { $regex: search, $options: 'i' } },
                { title: { $regex: search, $options: 'i' } },
                { applicantName: { $regex: search, $options: 'i' } }
            ];
        }

        // 筛选
        if (type) query.type = type;
        if (status) query.status = status;
        if (subType) query.subType = subType;
        if (urgency) query.urgency = urgency;

        const approvals = await Approval.find(query)
            .populate('applicantId', 'name employeeNumber position')
            .populate('approvalFlow.approverId', 'name position')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Approval.countDocuments(query);

        res.json({
            approvals,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({ message: '获取审批列表失败', error: error.message });
    }
});

// 获取单个审批详情
router.get('/:id', auth, async (req, res) => {
    try {
        const approval = await Approval.findById(req.params.id)
            .populate('applicantId', 'name employeeNumber position departmentName')
            .populate('approvalFlow.approverId', 'name position departmentName')
            .populate('ccList.employeeId', 'name position');

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        res.json({ approval });
    } catch (error) {
        res.status(500).json({ message: '获取审批详情失败', error: error.message });
    }
});

// 创建审批
router.post('/', auth, async (req, res) => {
    try {
        const approvalNumber = await generateApprovalNumber(req.body.type);

        // 通过用户邮箱查找员工信息
        const User = require('../models/User');
        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ message: '用户不存在' });
        }

        // 通过邮箱查找对应的员工
        const applicant = await Employee.findOne({ email: user.email });
        if (!applicant) {
            return res.status(404).json({ message: '申请人不存在，请先创建员工信息' });
        }

        const approval = new Approval({
            ...req.body,
            approvalNumber,
            applicantId: applicant._id,
            applicantName: applicant.name,
            applicantDepartment: applicant.departmentName,
            applicantPosition: applicant.position
        });

        await approval.save();

        res.status(201).json({ message: '审批创建成功', approval });
    } catch (error) {
        res.status(400).json({ message: '创建审批失败', error: error.message });
    }
});

// 审批操作（同意/驳回/转交）
router.post('/:id/approve', auth, async (req, res) => {
    try {
        const { action, comment, transferTo } = req.body; // action: 同意/驳回/转交
        const approval = await Approval.findById(req.params.id);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        // 查找当前用户在审批流程中的节点
        const nodeIndex = approval.approvalFlow.findIndex(
            node => node.approverId.toString() === req.user.userId && node.action === '待审批'
        );

        if (nodeIndex === -1) {
            return res.status(403).json({ message: '您没有权限审批此申请' });
        }

        // 更新审批节点
        approval.approvalFlow[nodeIndex].action = action;
        approval.approvalFlow[nodeIndex].comment = comment;
        approval.approvalFlow[nodeIndex].approvalDate = new Date();

        // 如果是转交
        if (action === '转交' && transferTo) {
            const transferEmployee = await Employee.findById(transferTo);
            if (!transferEmployee) {
                return res.status(404).json({ message: '目标员工不存在' });
            }
            approval.approvalFlow[nodeIndex].approverId = transferTo;
            approval.approvalFlow[nodeIndex].approverName = transferEmployee.name;
            approval.approvalFlow[nodeIndex].approverPosition = transferEmployee.position;
            approval.approvalFlow[nodeIndex].action = '待审批';
        } else if (action === '驳回') {
            // 驳回则整个审批流程结束
            approval.status = '已驳回';
            approval.completedDate = new Date();
            approval.finalComment = comment;
        } else if (action === '同意') {
            // 检查是否还有后续审批节点
            const nextNode = approval.approvalFlow.find(
                (node, index) => index > nodeIndex && node.action === '待审批'
            );

            if (nextNode) {
                approval.status = '审批中';
                approval.currentNode = nodeIndex + 1;
            } else {
                // 所有节点都已审批通过
                approval.status = '已通过';
                approval.completedDate = new Date();
            }
        }

        await approval.save();

        res.json({ message: '审批操作成功', approval });
    } catch (error) {
        res.status(400).json({ message: '审批操作失败', error: error.message });
    }
});

// 撤回审批
router.post('/:id/withdraw', auth, async (req, res) => {
    try {
        const approval = await Approval.findById(req.params.id);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        if (approval.applicantId.toString() !== req.user.userId) {
            return res.status(403).json({ message: '只能撤回自己发起的审批' });
        }

        if (approval.status === '已通过' || approval.status === '已驳回') {
            return res.status(400).json({ message: '已完成的审批无法撤回' });
        }

        approval.status = '已撤回';
        approval.completedDate = new Date();
        await approval.save();

        res.json({ message: '撤回成功', approval });
    } catch (error) {
        res.status(400).json({ message: '撤回失败', error: error.message });
    }
});

// 更新审批
router.put('/:id', auth, async (req, res) => {
    try {
        const approval = await Approval.findById(req.params.id);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        if (approval.applicantId.toString() !== req.user.userId) {
            return res.status(403).json({ message: '只能修改自己发起的审批' });
        }

        if (approval.status !== '待审批') {
            return res.status(400).json({ message: '审批已开始，无法修改' });
        }

        Object.assign(approval, req.body);
        await approval.save();

        res.json({ message: '更新成功', approval });
    } catch (error) {
        res.status(400).json({ message: '更新失败', error: error.message });
    }
});

// 删除审批
router.delete('/:id', auth, async (req, res) => {
    try {
        const approval = await Approval.findById(req.params.id);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        if (approval.applicantId.toString() !== req.user.userId) {
            return res.status(403).json({ message: '只能删除自己发起的审批' });
        }

        await Approval.findByIdAndDelete(req.params.id);
        res.json({ message: '删除成功' });
    } catch (error) {
        res.status(500).json({ message: '删除失败', error: error.message });
    }
});

// 批量删除审批
router.delete('/batch/delete', auth, async (req, res) => {
    try {
        const { ids } = req.body;
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的审批' });
        }

        // 只能删除自己发起的审批
        const result = await Approval.deleteMany({
            _id: { $in: ids },
            applicantId: req.user.userId
        });

        res.json({ message: `成功删除 ${result.deletedCount} 条审批`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

module.exports = router;
