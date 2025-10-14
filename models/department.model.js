const mongoose = require('mongoose')

const departmentSchema = new mongoose.Schema({
    name : {
        type : String,
        required : [true, 'Tên phòng ban là bắt buộc'],
        trim : true,
        unique : true
    },
    branch: {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'Branch',
        required : [true, 'Chi nhánh là bắt buộc']
    },
    manager : {
        type : String,
        required : [true, 'Người quản lí là bắt buộc']
    },
    isActive: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Department', departmentSchema);