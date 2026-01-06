const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    description: String,
    permissions: [{
        module: String,        // 模块名称：customer, order, product, etc.
        actions: [String]      // 操作权限：view, create, edit, delete, export, import
    }],
    level: {
        type: Number,
        default: 1
    },
    status: {
        type: String,
        enum: ['启用', '停用'],
        default: '启用'
    },
    isSystem: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

roleSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Role', roleSchema);
