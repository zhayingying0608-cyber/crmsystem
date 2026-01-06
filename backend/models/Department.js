const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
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
    parentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        default: null
    },
    managerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    managerName: String,
    description: String,
    level: {
        type: Number,
        default: 1
    },
    employeeCount: {
        type: Number,
        default: 0
    },
    status: {
        type: String,
        enum: ['正常', '停用'],
        default: '正常'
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

departmentSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Department', departmentSchema);
