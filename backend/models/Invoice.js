const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema({
    invoiceNumber: {
        type: String,
        required: true,
        unique: true
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    contractId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Contract'
    },
    customerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Customer',
        required: true
    },
    customerName: String,
    type: {
        type: String,
        enum: ['增值税专用发票', '增值税普通发票', '电子发票', '其他'],
        default: '增值税普通发票'
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    taxRate: {
        type: Number,
        default: 0.13
    },
    taxAmount: Number,
    totalAmount: Number,
    issueDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['待开具', '已开具', '已发送', '已作废'],
        default: '待开具'
    },
    items: [{
        name: String,
        specification: String,
        unit: String,
        quantity: Number,
        unitPrice: Number,
        amount: Number,
        taxRate: Number,
        taxAmount: Number
    }],
    buyerInfo: {
        name: String,
        taxNumber: String,
        address: String,
        phone: String,
        bankAccount: String
    },
    sellerInfo: {
        name: String,
        taxNumber: String,
        address: String,
        phone: String,
        bankAccount: String
    },
    notes: String,
    attachments: [String],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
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

invoiceSchema.pre('save', function (next) {
    this.taxAmount = this.amount * this.taxRate;
    this.totalAmount = this.amount + this.taxAmount;
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Invoice', invoiceSchema);
