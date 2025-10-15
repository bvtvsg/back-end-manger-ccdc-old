const mongoose = require('mongoose');

const subToolSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Mã là bắt buộc'],
        unique: true,
        uppercase: true,
        trim: true,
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
    // Loại thiết bị phụ
    subToolType: {
        type: String,
        enum: [
            'Thùng CPU',      // Case chứa linh kiện
            'Màn hình',       // Monitor
            'Bàn phím',       // Keyboard
            'Chuột',          // Mouse
            'Loa',            // Speaker
            'Webcam',         // Webcam
            'Tai nghe',       // Headset
            'Máy in',         // Printer
            'Scanner',        // Scanner
            'UPS',            // Bộ lưu điện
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
    serialNumber: {
        type: String,
        trim: true,
        unique: true,
        sparse: true
    },
    // Thông số kỹ thuật (cho màn hình, bàn phím...)
    specifications: {
        // Màn hình
        screenSize: String,         // 24", 27"
        resolution: String,         // 1920x1080, 2560x1440
        refreshRate: String,        // 60Hz, 144Hz
        panelType: String,          // IPS, VA, TN
        
        // Bàn phím/Chuột
        connectionType: String,     // USB, Wireless, Bluetooth
        dpi: String,                // DPI chuột
        switchType: String,         // Red, Blue, Brown switch
        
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
    // Có chứa linh kiện bên trong không (cho Thùng CPU)
    hasComponents: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Virtual: Lấy danh sách components bên trong
subToolSchema.virtual('components', {
    ref: 'Component',
    localField: '_id',
    foreignField: 'subTool'
});

// Virtual: Đếm số components
subToolSchema.virtual('componentsCount', {
    ref: 'Component',
    localField: '_id',
    foreignField: 'subTool',
    count: true
});

subToolSchema.virtual('isUnderWarranty').get(function() {
    if (!this.warrantyUntil) return false;
    return new Date() < this.warrantyUntil;
});

subToolSchema.set('toJSON', { virtuals: true });
subToolSchema.set('toObject', { virtuals: true });

// Auto generate code
subToolSchema.pre('save', async function(next) {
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
                
                // Format: PARENT-TYPE-NUMBER
                // VD: PC001-CPU-001, PC001-MON-001
                const typeCode = this.subToolType.replace(/\s+/g, '').substring(0, 3).toUpperCase();
                this.code = `${parentTool.code}-${typeCode}${String(count + 1).padStart(3, '0')}`;
            }
        } catch (error) {
            return next(error);
        }
    }
    next();
});

module.exports = mongoose.model('SubTool', subToolSchema);