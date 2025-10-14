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
        enum: ['Giao', 'Thu hồi','Chuyển giao', 'Cập nhật', 'Xóa'],
        required: true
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
    timestamps: true // tạo createdAt và updatedAt tự động
});

module.exports = mongoose.model('ToolHistory', toolHistorySchema);
