const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    position: {
        type: String,
        trim: true
    },
    department: {
        type: String,
        trim: true
    },
    phone: {
        type: String,
        required: true
    },
    email: {
        type: String,
        lowercase: true
    },
    wechat: String,
    qq: String,
    isPrimary: {
        type: Boolean,
        default: false
    },
    birthday: Date,
    gender: {
        type: String,
        enum: ['男', '女', '其他']
    },
    tags: [String],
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

contactSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Contact', contactSchema);
