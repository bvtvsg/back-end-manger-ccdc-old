const mongoose = require('mongoose');

const subToolSchema = new mongoose.Schema({
    code: {
        type: String,
        unique: true,
        uppercase: true,
        trim: true,
        sparse: true
    },
    name: {
        type: String,
        required: [true, 'Tên là bắt buộc'],
        trim: true,
    },
    parentTool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tool',
        required: [true, 'Tool cha là bắt buộc']
    },
    subToolType: {
        type: String,
        enum: [
            'Thùng CPU',
            'Màn hình',
            'Bàn phím',
            'Chuột',
            'Loa',
            'Webcam',
            'Tai nghe',
            'Máy in',
            'Scanner',
            'UPS',
            'Khác'
        ],
        required: [true, 'Loại SubTool là bắt buộc']
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: [true, 'Danh mục là bắt buộc']
    },
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Chi nhánh là bắt buộc']
    },
    brand: {
        type: String,
        trim: true
    },
    model: {
        type: String,
        trim: true
    },
    quantity: {
        type: Number,
    },
    serialNumber: {
        type: String,
        trim: true,
        unique: true,
        sparse: true,
    },
    specifications: {
        screenSize: String,
        resolution: String,
        refreshRate: String,
        panelType: String,
        connectionType: String,
        dpi: String,
        switchType: String,
        other: {
            type: Map,
            of: String
        }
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
        default: 'Đang sử dụng'
    },
    condition: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng'],
        default: 'Tốt'
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee'
    },
    assignedDate: {
        type: Date
    },
    notes: {
        type: String,
        trim: true
    },
    hasComponents: {
        type: Boolean,
        default: false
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

subToolSchema.index({ parentTool: 1, subToolType: 1 });
subToolSchema.index({ code: 1, serialNumber: 1 });
subToolSchema.index({ status: 1 });

subToolSchema.virtual('components', {
    ref: 'Component',
    localField: '_id',
    foreignField: 'subTool'
});

subToolSchema.virtual('componentsCount', {
    ref: 'Component',
    localField: '_id',
    foreignField: 'subTool',
    count: true
});

subToolSchema.virtual('isUnderWarranty').get(function () {
    if (!this.warrantyUntil) return false;
    return new Date() < this.warrantyUntil;
});

subToolSchema.set('toJSON', { virtuals: true });
subToolSchema.set('toObject', { virtuals: true });

subToolSchema.pre('save', async function (next) {
    if (!this.code && this.parentTool) {
        try {
            const Tool = mongoose.model('Tool');
            const parentTool = await Tool.findById(this.parentTool);

            if (parentTool) {
                const SubTool = mongoose.model('SubTool');
                const count = await SubTool.countDocuments({
                    parentTool: this.parentTool,
                    subToolType: this.subToolType
                });

                const typeCode = this.subToolType.replace(/\s+/g, '').substring(0, 3).toUpperCase();
                this.code = `${typeCode}${String(count + 1).padStart(3, '0')}`;
            }
        } catch (error) {
            return next(error);
        }
    }
    next();
});

module.exports = mongoose.model('SubTool', subToolSchema);