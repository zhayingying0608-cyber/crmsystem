const mongoose = require('mongoose');

const approvalSchema = new mongoose.Schema({
    // 审批编号
    approvalNumber: {
        type: String,
        required: true,
        unique: true
    },
    // 审批类型：人事、考勤、财务、行政
    type: {
        type: String,
        enum: ['人事', '考勤', '财务', '行政'],
        required: true
    },
    // 审批子类型
    subType: {
        type: String,
        required: true
        // 人事：入职申请、离职申请、转正申请、调岗申请、加薪申请
        // 考勤：请假申请、加班申请、出差申请、外出申请、补卡申请
        // 财务：报销申请、借款申请、付款申请、发票申请、预算申请
        // 行政：用品申请、资产申请、会议室申请、用车申请、印章申请
    },
    // 申请标题
    title: {
        type: String,
        required: true
    },
    // 申请内容/说明
    content: {
        type: String,
        required: true
    },
    // 申请金额（财务类审批）
    amount: {
        type: Number,
        default: 0
    },
    // 开始日期（考勤类审批）
    startDate: Date,
    // 结束日期（考勤类审批）
    endDate: Date,
    // 天数/时长
    duration: Number,
    // 申请详情（JSON格式存储不同类型的特定字段）
    details: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    // 附件
    attachments: [{
        name: String,
        url: String,
        size: Number,
        uploadDate: Date
    }],
    // 申请人信息
    applicantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    applicantName: String,
    applicantDepartment: String,
    applicantPosition: String,
    // 审批状态
    status: {
        type: String,
        enum: ['草稿', '待审批', '审批中', '已通过', '已驳回', '已撤回'],
        default: '待审批'
    },
    // 当前审批节点
    currentNode: {
        type: Number,
        default: 0
    },
    // 审批流程
    approvalFlow: [{
        nodeId: Number,
        nodeName: String,
        approverId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Employee'
        },
        approverName: String,
        approverPosition: String,
        action: {
            type: String,
            enum: ['未开始', '待审批', '同意', '驳回', '转交'],
            default: '待审批'
        },
        comment: String,
        approvalDate: Date,
        isRequired: {
            type: Boolean,
            default: true
        }
    }],
    // 抄送人
    ccList: [{
        employeeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Employee'
        },
        employeeName: String,
        readStatus: {
            type: Boolean,
            default: false
        },
        readDate: Date
    }],
    // 紧急程度
    urgency: {
        type: String,
        enum: ['普通', '紧急', '特急'],
        default: '普通'
    },
    // 审批意见汇总
    finalComment: String,
    // 完成时间
    completedDate: Date,
    // 创建时间
    createdAt: {
        type: Date,
        default: Date.now
    },
    // 更新时间
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// 保存前更新时间
approvalSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Approval', approvalSchema);
