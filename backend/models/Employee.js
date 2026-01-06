const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
    employeeNumber: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true
    },
    departmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department'
    },
    departmentName: String,
    position: {
        type: String,
        required: true
    },
    roleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Role'
    },
    roleName: String,
    gender: {
        type: String,
        enum: ['男', '女', '其他'],
        default: '其他'
    },
    birthDate: Date,
    hireDate: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['在职', '离职', '休假'],
        default: '在职'
    },
    avatar: String,
    address: {
        province: String,
        city: String,
        district: String,
        detail: String
    },
    emergencyContact: {
        name: String,
        relationship: String,
        phone: String
    },
    notes: String,
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

employeeSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Employee', employeeSchema);
