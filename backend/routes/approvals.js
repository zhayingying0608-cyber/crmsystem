const express = require('express');
const router = express.Router();
const Approval = require('../models/Approval');
const Employee = require('../models/Employee');
const User = require('../models/User');
const auth = require('../middleware/auth');
const {
    APPROVAL_ACTIONS,
    APPROVAL_STATUSES,
    getCurrentPendingNodeIndex,
    isActiveApprovalStatus,
    normalizeApprovalFlowForStatus,
    normalizeApprovalForDisplay
} = require('../utils/approvalWorkflow');

const getCurrentEmployee = async (req) => {
    const user = await User.findById(req.user.userId).select('email employeeId');
    if (!user) {
        return null;
    }

    if (user.employeeId) {
        const employee = await Employee.findById(user.employeeId);
        if (employee) {
            return employee;
        }
    }

    const employee = await Employee.findOne({ email: user.email });
    if (employee) {
        user.employeeId = employee._id;
        await user.save();
    }

    return employee;
};

const buildCurrentPendingQuery = (employeeId) => ({
    $expr: {
        $and: [
            { $eq: [{ $arrayElemAt: ['$approvalFlow.approverId', '$currentNode'] }, employeeId] },
            { $eq: [{ $arrayElemAt: ['$approvalFlow.action', '$currentNode'] }, APPROVAL_ACTIONS.PENDING] }
        ]
    },
    status: { $in: [APPROVAL_STATUSES.PENDING, APPROVAL_STATUSES.IN_PROGRESS] }
});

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
        const employee = await getCurrentEmployee(req);
        if (!employee) {
            return res.status(404).json({ message: '当前用户未关联员工信息' });
        }
        const employeeId = employee._id;

        // 我发起的
        const myApprovals = await Approval.countDocuments({ applicantId: employeeId });

        // 与我相关的全部
        const allApprovals = await Approval.countDocuments({
            $or: [
                { applicantId: employeeId },
                { approvalFlow: { $elemMatch: { approverId: employeeId } } },
                { 'ccList.employeeId': employeeId }
            ]
        });

        // 待我审批
        const pendingApprovals = await Approval.countDocuments(buildCurrentPendingQuery(employeeId));

        // 我已审批
        const approvedByMe = await Approval.countDocuments({
            approvalFlow: {
                $elemMatch: {
                    approverId: employeeId,
                    action: { $in: [APPROVAL_ACTIONS.APPROVED, APPROVAL_ACTIONS.REJECTED] }
                }
            }
        });

        // 抄送我的
        const ccToMe = await Approval.countDocuments({
            'ccList.employeeId': employeeId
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
            allApprovals,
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
        const employee = await getCurrentEmployee(req);
        if (!employee) {
            return res.status(404).json({ message: '当前用户未关联员工信息' });
        }
        const employeeId = employee._id;

        let query = {};

        // 根据视图类型筛选
        if (req.user.role === 'admin' && view === 'all') {
            query = {};
        } else if (view === 'my') {
            query.applicantId = employeeId;
        } else if (view === 'pending') {
            query = { ...query, ...buildCurrentPendingQuery(employeeId) };
        } else if (view === 'approved') {
            query.approvalFlow = {
                $elemMatch: {
                    approverId: employeeId,
                    action: { $in: [APPROVAL_ACTIONS.APPROVED, APPROVAL_ACTIONS.REJECTED] }
                }
            };
        } else if (view === 'cc') {
            query['ccList.employeeId'] = employeeId;
        } else if (view === 'all') {
            query.$or = [
                { applicantId: employeeId },
                { approvalFlow: { $elemMatch: { approverId: employeeId } } },
                { 'ccList.employeeId': employeeId }
            ];
        }

        // 搜索
        if (search) {
            const searchConditions = [
                { approvalNumber: { $regex: search, $options: 'i' } },
                { title: { $regex: search, $options: 'i' } },
                { applicantName: { $regex: search, $options: 'i' } }
            ];

            if (query.$or) {
                query.$and = [
                    { $or: query.$or },
                    { $or: searchConditions }
                ];
                delete query.$or;
            } else {
                query.$or = searchConditions;
            }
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
            approvals: approvals.map(normalizeApprovalForDisplay),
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

        res.json({ approval: normalizeApprovalForDisplay(approval) });
    } catch (error) {
        res.status(500).json({ message: '获取审批详情失败', error: error.message });
    }
});

// 创建审批
router.post('/', auth, async (req, res) => {
    try {
        const approvalStatus = req.body.status === APPROVAL_STATUSES.DRAFT
            ? APPROVAL_STATUSES.DRAFT
            : APPROVAL_STATUSES.PENDING;
        const approvalFlow = normalizeApprovalFlowForStatus(req.body.approvalFlow, approvalStatus);
        const approvalNumber = await generateApprovalNumber(req.body.type);

        const applicant = await getCurrentEmployee(req);
        if (!applicant) {
            return res.status(404).json({ message: '申请人不存在，请先创建员工信息' });
        }

        const approval = new Approval({
            ...req.body,
            approvalNumber,
            status: approvalStatus,
            currentNode: 0,
            approvalFlow,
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
        const employee = await getCurrentEmployee(req);
        if (!employee) {
            return res.status(404).json({ message: '当前用户未关联员工信息' });
        }
        const nodeIndex = getCurrentPendingNodeIndex(approval);

        if (
            nodeIndex === -1 ||
            approval.approvalFlow[nodeIndex].approverId.toString() !== employee._id.toString()
        ) {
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
            approval.approvalFlow[nodeIndex].action = APPROVAL_ACTIONS.PENDING;
        } else if (action === APPROVAL_ACTIONS.REJECTED) {
            // 驳回则整个审批流程结束
            approval.status = APPROVAL_STATUSES.REJECTED;
            approval.completedDate = new Date();
            approval.finalComment = comment;
        } else if (action === APPROVAL_ACTIONS.APPROVED) {
            // 检查是否还有后续审批节点
            const nextNodeIndex = approval.approvalFlow.findIndex((node, index) => (
                index > nodeIndex && node.action === APPROVAL_ACTIONS.INACTIVE
            ));

            if (nextNodeIndex !== -1) {
                approval.status = APPROVAL_STATUSES.IN_PROGRESS;
                approval.currentNode = nextNodeIndex;
                approval.approvalFlow[nextNodeIndex].action = APPROVAL_ACTIONS.PENDING;
            } else {
                // 所有节点都已审批通过
                approval.status = APPROVAL_STATUSES.APPROVED;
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
        const employee = await getCurrentEmployee(req);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        if (!employee || approval.applicantId.toString() !== employee._id.toString()) {
            return res.status(403).json({ message: '只能撤回自己发起的审批' });
        }

        if ([APPROVAL_STATUSES.APPROVED, APPROVAL_STATUSES.REJECTED, APPROVAL_STATUSES.WITHDRAWN].includes(approval.status)) {
            return res.status(400).json({ message: '已完成的审批无法撤回' });
        }

        approval.status = APPROVAL_STATUSES.WITHDRAWN;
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
        const employee = await getCurrentEmployee(req);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        if (!employee || approval.applicantId.toString() !== employee._id.toString()) {
            return res.status(403).json({ message: '只能修改自己发起的审批' });
        }

        if (![APPROVAL_STATUSES.DRAFT, APPROVAL_STATUSES.PENDING].includes(approval.status)) {
            return res.status(400).json({ message: '审批已开始，无法修改' });
        }

        const nextStatus = req.body.status === APPROVAL_STATUSES.DRAFT
            ? APPROVAL_STATUSES.DRAFT
            : APPROVAL_STATUSES.PENDING;
        const approvalFlow = normalizeApprovalFlowForStatus(req.body.approvalFlow, nextStatus);

        Object.assign(approval, req.body, {
            status: nextStatus,
            currentNode: 0,
            approvalFlow,
            completedDate: undefined,
            finalComment: undefined
        });
        await approval.save();

        res.json({ message: nextStatus === APPROVAL_STATUSES.DRAFT ? '草稿更新成功' : '审批更新成功', approval });
    } catch (error) {
        res.status(400).json({ message: '更新失败', error: error.message });
    }
});

// 删除审批
router.delete('/:id', auth, async (req, res) => {
    try {
        const approval = await Approval.findById(req.params.id);
        const employee = await getCurrentEmployee(req);

        if (!approval) {
            return res.status(404).json({ message: '审批不存在' });
        }

        if (!employee || approval.applicantId.toString() !== employee._id.toString()) {
            return res.status(403).json({ message: '只能删除自己发起的审批' });
        }

        if (isActiveApprovalStatus(approval.status)) {
            return res.status(400).json({ message: '审批流转中，无法删除' });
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
        const employee = await getCurrentEmployee(req);
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: '请选择要删除的审批' });
        }
        if (!employee) {
            return res.status(404).json({ message: '当前用户未关联员工信息' });
        }

        // 只能删除自己发起的审批
        const result = await Approval.deleteMany({
            _id: { $in: ids },
            applicantId: employee._id,
            status: { $nin: [APPROVAL_STATUSES.PENDING, APPROVAL_STATUSES.IN_PROGRESS] }
        });

        res.json({ message: `成功删除 ${result.deletedCount} 条审批`, result });
    } catch (error) {
        res.status(500).json({ message: '批量删除失败', error: error.message });
    }
});

module.exports = router;
