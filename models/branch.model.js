const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Mã chi nhánh là bắt buộc'],
        unique: true,
        uppercase: true,
        trim: true
    },
    name: {
        type: String,
        required: [true, 'Tên chi nhánh là bắt buộc'],
    },
    address: {
        type: String,
        required: [true, 'Địa chỉ là bắt buộc']
    },
    manager: {
        type: String
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

branchSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Branch', branchSchema)