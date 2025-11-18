const mongoose = require('mongoose');

const positionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Vui lòng nhập chức vụ']
    },
    isActive: {
        type: Boolean,
        default: true
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: [true, 'Phòng ban là bắt buộc']
    }
}, { timestamps: true });

module.exports = mongoose.model('Position', positionSchema);