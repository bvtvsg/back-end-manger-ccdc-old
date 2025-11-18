const { default: mongoose } = require("mongoose");

const employeeSchema = new mongoose.Schema({
    code : {
        type : String,
        required : [true, 'Mã nhân viên là bắt buộc'],
        trim : true
    },
    name: {
        type: String,
        required: [true, 'Họ tên là bắt buộc'],
        trim: true
    },
    position: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Position',
        required: [true, 'Chức vụ là bắt buộc'],
    },
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: [true, 'Phòng ban là bắt buộc'],
    },
    branch: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
        required: [true, 'Chi nhánh là bắt buộc']
    },
    phone: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Email không hợp lệ']
    },
    address: {
        type: String,
        trim: true
    },
    joinDate: {
        type: Date,
        default: Date.now
    },
    dateOfBirth: {
        type: Date
    },
    identityCard: {
        type: String,
        trim: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    notes: {
        type: String
    },
}, {
    timestamps: true
});

employeeSchema.virtual('age').get(function () {
    if (!this.dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(this.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
});

employeeSchema.set('toJSON', { virtuals: true });
employeeSchema.set('toObject', { virtuals: true });
module.exports = mongoose.model('Employee', employeeSchema);