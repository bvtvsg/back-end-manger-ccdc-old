const { default: mongoose } = require("mongoose");

const toolSchema = new mongoose.Schema({
    code: {
        type: String,
        unique: true,
        uppercase: true,
        trim: true,
    },
    name: {
        type: String,
        required: [true, 'Tên công cụ là bắt buộc'],
        trim: true,
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: [true, 'Danh mục là bắt buộc']
    },
    quantity: {
        type: Number,
    },
    brand: {
        type: String,
        trim: true
    },
    model: {
        type: String,
        trim: true
    },
    serialNumber: {
        type: String,
        trim: true,
        unique: true,
        sparse: true
    },
    purchaseDate: {
        type: Date
    },
    purchasePrice: {
        type: Number,
        min: [0, 'Giá không thể âm']
    },
    warrantyUntil: {
        type: Date
    },
    status: {
        type: String,
        enum: ['Khả dụng', 'Đang sử dụng', 'Bảo trì', 'Hỏng', 'Thanh lý'],
        default: 'Khả dụng'
    },
    condition: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng'],
        default: 'Tốt'
    },
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Chi nhánh là bắt buộc']
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: [true, 'Chi nhánh là bắt buộc']
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    assignedDate: {
        type: Date
    },
    notes: {
        type: String
    },
    specifications: {
        type: Map,
        of: String
    },
    isDelete: {
        type: Boolean,
        default: false
    },
    deletedAt: {
        type: Date,
        default: null
    },
    deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    restoredAt: {
        type: Date,
        default: null
    },
    restoredBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }
}, {
    timestamps: true
});

toolSchema.index({ code: 1, name: 'text', serialNumber: 1 });
toolSchema.index({ branch: 1, status: 1 });
toolSchema.index({ assignedTo: 1 });

toolSchema.virtual('isUnderWarranty').get(function () {
    if (!this.warrantyUntil) return false;
    return new Date() < this.warrantyUntil;
});

toolSchema.set('toJSON', { virtuals: true });
toolSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Tool', toolSchema);