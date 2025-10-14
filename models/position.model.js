const mongoose = require('mongoose');

const positionSchema = new mongoose.Schema({
    name : {
        type : String,
        required : [true, 'Vui lòng nhập chức vụ']
    },
    isActive: {
        type: Boolean,
        default: true
    }
},  { timestamps: true });

module.exports = mongoose.model('Positon', positionSchema);