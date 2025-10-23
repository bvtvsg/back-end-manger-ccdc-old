const mongoose = require('mongoose');

const componentSchema = new mongoose.Schema({
    code: {
        type: String,
        unique: true,
        uppercase: true,
        trim: true,
    },
    name: {
        type: String,
        required: [true, 'Tên linh kiện là bắt buộc'],
        trim: true,
    },
    subTool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubTool',
        required: [true, 'SubTool cha là bắt buộc']
    },
    parentTool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tool',
        required: [true, 'Tool cha là bắt buộc']
    },
    componentType: {
        type: String,
        enum: [
            'CPU',
            'Mainboard',
            'RAM',
            'VGA',
            'HDD',
            'SSD',
            'PSU',
            'Cooler',
            'Fan',
            'Case',
            'NetworkCard',
            'Khác'
        ],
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
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: [true, 'Nhân viên là bắt buộc']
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
    specifications: {
        // CPU
        cores: Number,
        threads: Number,
        baseClock: String,
        boostClock: String,
        cache: String,
        tdp: String,
        socket: String,

        // RAM
        capacity: String,
        speed: String,
        generation: String,
        latency: String,

        // Storage
        storageCapacity: String,
        interface: String,
        readSpeed: String,
        writeSpeed: String,
        formFactor: String,

        // VGA
        vram: String,
        coreClock: String,
        memoryClock: String,
        powerConnector: String,

        // Mainboard
        chipset: String,
        memorySlots: Number,
        m2Slots: Number,
        pciSlots: Number,
        sataports: Number,

        // PSU
        wattage: String,
        efficiency: String,
        modular: String,

        other: {
            type: Map,
            of: String
        }
    },
    slot: {
        type: String,
        trim: true
    },
    position: {
        type: String,
        trim: true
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
        enum: ['Khả dụng', 'Đang sử dụng', 'Bảo trì', 'Hỏng', 'Đã nâng cấp', 'Thanh lý'],
        default: 'Đang sử dụng'
    },
    condition: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng'],
        default: 'Tốt'
    },
    performance: {
        benchmarkScore: Number,
        temperature: Number,
        powerConsumption: Number,
        noise: String
    },
    upgradedFrom: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Component'
    },
    upgradedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Component'
    },
    upgradeDate: {
        type: Date
    },
    upgradeReason: {
        type: String,
        trim: true
    },
    compatibility: {
        compatibleWith: [String],
        requires: String,
        notes: String
    },
    maintenanceRequired: {
        type: Boolean,
        default: false
    },
    lastMaintenanceDate: {
        type: Date
    },
    nextMaintenanceDate: {
        type: Date
    },
    notes: {
        type: String,
        trim: true
    },
    isRemovable: {
        type: Boolean,
        default: true
    },
    upgradePriority: {
        type: String,
        enum: ['Thấp', 'Trung bình', 'Cao', 'Khẩn cấp'],
        default: 'Thấp'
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

componentSchema.index({ subTool: 1, componentType: 1 });
componentSchema.index({ parentTool: 1 });
componentSchema.index({ code: 1, serialNumber: 1 });
componentSchema.index({ componentType: 1, status: 1 });

componentSchema.virtual('isUnderWarranty').get(function () {
    if (!this.warrantyUntil) return false;
    return new Date() < this.warrantyUntil;
});

componentSchema.virtual('usageMonths').get(function () {
    if (!this.purchaseDate) return 0;
    const now = new Date();
    const purchase = new Date(this.purchaseDate);
    return Math.floor((now - purchase) / (1000 * 60 * 60 * 24 * 30));
});

componentSchema.set('toJSON', { virtuals: true });
componentSchema.set('toObject', { virtuals: true });

componentSchema.pre('save', async function (next) {
    // Nếu đã có code rồi thì bỏ qua
    if (this.code) return next();

    try {
        const Component = mongoose.model('Component');

        // Đếm số lượng component có cùng loại
        const count = await Component.countDocuments({
            componentType: this.componentType
        });

        // Tạo code theo dạng: RAM01, CPU02,...
        const typeCode = this.componentType.replace(/\s+/g, '').substring(0, 3).toUpperCase();
        this.code = `${typeCode}${String(count + 1).padStart(2, '0')}`;

        next();
    } catch (error) {
        next(error);
    }
});

module.exports = mongoose.model('Component', componentSchema);