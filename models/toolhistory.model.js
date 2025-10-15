const mongoose = require('mongoose');

const toolHistorySchema = new mongoose.Schema({
    tool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tool',
        required: true
    },
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: true
    },
    action: {
        type: String,
        enum: [
            'Giao',
            'Thu hồi',
            'Chuyển giao',
            'Cập nhật',
            'Xóa',
            'Thêm linh kiện',      // Thêm linh kiện mới
            'Nâng cấp linh kiện',  // Nâng cấp/thay thế linh kiện
            'Gỡ linh kiện',        // Tháo linh kiện ra
            'Sửa chữa linh kiện',  // Sửa chữa linh kiện
            'Bảo dưỡng'            // Bảo dưỡng
        ],
        required: true
    },
    upgradeInfo: {
        oldComponent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SubTool'
        },
        newComponent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'SubTool'
        },
        componentType: String,  // RAM, CPU, SSD...
        reason: String,         // Lý do nâng cấp
        oldSpecs: {            // Thông số cũ
            type: Map,
            of: String
        },
        newSpecs: {            // Thông số mới
            type: Map,
            of: String
        },
        costDifference: Number, // Chênh lệch giá
        performanceGain: Number // Tăng hiệu năng (%)
    },
    condition: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng'],
        default: 'Tốt'
    },
    notes: {
        type: String,
        trim: true
    },
    performedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
}, {
    timestamps: true
});

toolHistorySchema.index({ tool: 1, action: 1 });
toolHistorySchema.index({ subTool: 1 });
toolHistorySchema.index({ 'upgradeInfo.oldComponent': 1 });
toolHistorySchema.index({ 'upgradeInfo.newComponent': 1 });
toolHistorySchema.index({ createdAt: -1 });

module.exports = mongoose.model('ToolHistory', toolHistorySchema);
