const mongoose = require('mongoose');

const toolHistorySchema = new mongoose.Schema({
    tool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tool',
        required: true
    },
    subTool: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SubTool'
    },
    component: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Component'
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
            'Thêm SubTool',
            'Chuyển SubTool',
            'Gỡ SubTool',
            'Thêm linh kiện',
            'Gỡ linh kiện',
            'Nâng cấp linh kiện',
            'Sửa chữa linh kiện',
            'Bảo dưỡng',
            'Chuyển SubTool vào',
            'Chuyển linh kiện vào',
            'Chuyển linh kiện',
            'Giao linh kiện',
            'Cập nhật theo SubTool'
        ],
        required: true
    },
    upgradeInfo: {
        oldComponent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Component'
        },
        newComponent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Component'
        },
        componentType: String,
        reason: String,
        oldSpecs: {
            type: Map,
            of: String
        },
        newSpecs: {
            type: Map,
            of: String
        },
        costDifference: Number,
        performanceGain: Number
    },
    condition: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng'],
        default: 'Tốt'
    },
    conditionBefore: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng']
    },
    conditionAfter: {
        type: String,
        enum: ['Mới', 'Tốt', 'Khá', 'Cũ', 'Hỏng']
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
    attachments: [{
        url: String,
        description: String,
        uploadedAt: Date
    }]
}, {
    timestamps: true
});

toolHistorySchema.index({ tool: 1, action: 1 });
toolHistorySchema.index({ subTool: 1 });
toolHistorySchema.index({ component: 1 });
toolHistorySchema.index({ 'upgradeInfo.oldComponent': 1 });
toolHistorySchema.index({ 'upgradeInfo.newComponent': 1 });
toolHistorySchema.index({ createdAt: -1 });

module.exports = mongoose.model('ToolHistory', toolHistorySchema);