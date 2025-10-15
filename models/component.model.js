const mongoose = require('mongoose');

const componentSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Mã linh kiện là bắt buộc'],
        unique: true,
        uppercase: true,
        trim: true,
    },
    name: {
        type: String,
        required: [true, 'Tên linh kiện là bắt buộc'],
        trim: true,
    },
    // Thuộc về SubTool (Thùng CPU)
    subTool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubTool',
        required: [true, 'SubTool cha là bắt buộc']
    },
    // Thuộc về Tool (Máy tính)
    parentTool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tool',
        required: [true, 'Tool cha là bắt buộc']
    },
    // Loại linh kiện
    componentType: {
        type: String,
        enum: [
            'CPU',           // Chip xử lý
            'Mainboard',     // Bo mạch chủ
            'RAM',           // Bộ nhớ RAM
            'VGA',           // Card đồ họa
            'HDD',           // Ổ cứng HDD
            'SSD',           // Ổ cứng SSD
            'PSU',           // Nguồn máy tính
            'Cooler',        // Tản nhiệt
            'Fan',           // Quạt
            'Case',          // Vỏ case
            'Optical',       // Ổ đĩa quang
            'NetworkCard',   // Card mạng
            'SoundCard',     // Card âm thanh
            'Khác'
        ],
        required: [true, 'Loại linh kiện là bắt buộc']
    },
    // Kế thừa từ Tool và SubTool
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
    // Thông tin sản phẩm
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
    // Thông số kỹ thuật chi tiết
    specifications: {
        // CPU
        cores: Number,              // Số nhân
        threads: Number,            // Số luồng
        baseClock: String,          // Xung nhịp cơ bản
        boostClock: String,         // Xung nhịp tối đa
        cache: String,              // Bộ nhớ đệm
        tdp: String,                // Công suất tiêu thụ
        socket: String,             // Socket CPU
        
        // RAM
        capacity: String,           // 8GB, 16GB, 32GB
        speed: String,              // 2666MHz, 3200MHz
        generation: String,         // DDR4, DDR5
        latency: String,            // CL16, CL18
        
        // Storage (HDD/SSD)
        storageCapacity: String,    // 500GB, 1TB, 2TB
        interface: String,          // SATA, NVMe, M.2
        readSpeed: String,          // 550MB/s
        writeSpeed: String,         // 520MB/s
        formFactor: String,         // 2.5", 3.5", M.2
        
        // VGA
        vram: String,               // 4GB, 6GB, 8GB
        coreClock: String,          // 1500MHz
        memoryClock: String,        // 14000MHz
        powerConnector: String,     // 8-pin, 6+2 pin
        
        // Mainboard
        chipset: String,            // B550, Z690
        memorySlots: Number,        // Số khe RAM
        m2Slots: Number,            // Số khe M.2
        pciSlots: Number,           // Số khe PCIe
        sataports: Number,         // Số cổng SATA
        
        // PSU
        wattage: String,            // 650W, 750W
        efficiency: String,         // 80+ Bronze, Gold
        modular: String,            // Full, Semi, Non
        
        // Khác
        other: {
            type: Map,
            of: String
        }
    },
    // Vị trí lắp đặt
    slot: {
        type: String,
        trim: true // RAM Slot 1, M.2 Slot 1, PCIe x16 Slot 1
    },
    position: {
        type: String,
        trim: true
    },
    // Giá cả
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
    // Trạng thái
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
    // Hiệu năng
    performance: {
        benchmarkScore: Number,
        temperature: Number,
        powerConsumption: Number,
        noise: String
    },
    // Lịch sử nâng cấp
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
    // Tương thích
    compatibility: {
        compatibleWith: [String],
        requires: String,
        notes: String
    },
    // Bảo dưỡng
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
    }
}, {
    timestamps: true
});

// Indexes
componentSchema.index({ subTool: 1, componentType: 1 });
componentSchema.index({ parentTool: 1 });
componentSchema.index({ code: 1, serialNumber: 1 });
componentSchema.index({ componentType: 1, status: 1 });

// Virtual
componentSchema.virtual('isUnderWarranty').get(function() {
    if (!this.warrantyUntil) return false;
    return new Date() < this.warrantyUntil;
});

componentSchema.virtual('usageMonths').get(function() {
    if (!this.purchaseDate) return 0;
    const now = new Date();
    const purchase = new Date(this.purchaseDate);
    return Math.floor((now - purchase) / (1000 * 60 * 60 * 24 * 30));
});

componentSchema.set('toJSON', { virtuals: true });
componentSchema.set('toObject', { virtuals: true });

// Middleware: Auto generate code
componentSchema.pre('save', async function(next) {
    if (!this.code && this.subTool) {
        try {
            const SubTool = mongoose.model('SubTool');
            const subTool = await SubTool.findById(this.subTool);
            
            if (subTool) {
                const Component = mongoose.model('Component');
                const count = await Component.countDocuments({ 
                    subTool: this.subTool,
                    componentType: this.componentType 
                });
                
                // Format: PARENT-SUBTOOL-TYPE-NUMBER
                // VD: PC001-CPU-RAM-001
                const typeCode = this.componentType.replace(/\s+/g, '').substring(0, 3).toUpperCase();
                this.code = `${subTool.code}-${typeCode}${String(count + 1).padStart(3, '0')}`;
            }
        } catch (error) {
            return next(error);
        }
    }
    next();
});

module.exports = mongoose.model('Component', componentSchema);