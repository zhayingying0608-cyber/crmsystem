const mongoose = require('mongoose');

const followUpSchema = new mongoose.Schema({
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },
    customerName: String,
    contactId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Contact'
    },
    contactName: String,
    type: {
        type: String,
        enum: ['电话', '邮件', '拜访', '会议', '其他'],
        required: true
    },
    subject: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true
    },
    followUpDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    nextFollowUpDate: Date,
    status: {
        type: String,
        enum: ['已完成', '进行中', '已取消'],
        default: '已完成'
    },
    result: {
        type: String,
        enum: ['成功', '失败', '待定'],
        default: '待定'
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    userName: String,
    attachments: [String],
    tags: [String],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

followUpSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('FollowUp', followUpSchema);
