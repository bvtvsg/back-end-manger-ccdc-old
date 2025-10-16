const SubTool = require('../models/subTool.model');
const Tool = require('../models/tool.model');
const ToolHistory = require('../models/toolhistory.model');


function removeVietnameseTones(str) {
    str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
    str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
    str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
    str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
    str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
    str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
    str = str.replace(/đ/g, "d");
    str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
    str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
    str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
    str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
    str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
    str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
    str = str.replace(/Đ/g, "D");
    str = str.replace(/[^a-zA-Z0-9\s]/g, "");
    return str;
}

async function generateToolCode(categoryName) {
    const normalizedName = removeVietnameseTones(categoryName);
    const prefix = normalizedName.replace(/\s+/g, '').toUpperCase();

    const lastTool = await Tool.find({ code: new RegExp(`^${prefix}`) })
        .sort({ code: -1 })
        .limit(1);

    if (lastTool.length === 0) {
        return `${prefix}01`;
    } else {
        const lastCode = lastTool[0].code;
        const match = lastCode.match(/\d+$/);
        let number = 1;
        if (match) {
            number = parseInt(match[0], 10) + 1;
        }
        const numberStr = number.toString().padStart(2, '0');
        return `${prefix}${numberStr}`;
    }
}

// Lấy tất cả SubTools
exports.getAll = async (req, res) => {
    try {
        const { parentTool, subToolType, status, branch } = req.query;

        const filter = {};
        if (parentTool) filter.parentTool = parentTool;
        if (subToolType) filter.subToolType = subToolType;
        if (status) filter.status = status;
        if (branch) filter.branch = branch;

        const subTools = await SubTool.find(filter)
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate({
                path: 'assignedTo',
                select: 'name position email',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate({
                path: 'components',
                select: 'code name componentType status condition'
            })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: subTools,
            count: subTools.length
        });
    } catch (error) {
        console.error('Get all sub-tools error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy SubTool theo ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;

        const subTool = await SubTool.findById(id)
            .populate('parentTool', 'code name brand model')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate({
                path: 'assignedTo',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate({
                path: 'components',
                select: 'code name componentType brand model status condition slot'
            });

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        res.json({
            success: true,
            data: subTool
        });
    } catch (error) {
        console.error('Get sub-tool by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy SubTools theo Tool cha
exports.getByParentTool = async (req, res) => {
    try {
        const { parentId } = req.params;

        const parentTool = await Tool.findById(parentId);
        if (!parentTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Tool cha'
            });
        }

        const subTools = await SubTool.find({ parentTool: parentId })
            .populate('category', 'name')
            .populate({
                path: 'assignedTo',
                select: 'name position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate({
                path: 'components',
                select: 'code name componentType status'
            })
            .sort({ subToolType: 1, createdAt: -1 });

        res.json({
            success: true,
            data: subTools,
            count: subTools.length,
            parentTool: {
                _id: parentTool._id,
                code: parentTool.code,
                name: parentTool.name
            }
        });
    } catch (error) {
        console.error('Get sub-tools by parent error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Tạo SubTool mới
exports.create = async (req, res) => {
    try {
        const { parentTool, name, subToolType, ...otherData } = req.body;

        const parent = await Tool.findById(parentTool);
        if (!parent) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Tool cha'
            });
        }

        const subTool = new SubTool({
            name,
            subToolType,
            parentTool,
            category: parent.category,
            branch: parent.branch,
            status: parent.status,
            assignedTo: parent.assignedTo,
            assignedDate: parent.assignedDate,
            ...otherData
        });

        await subTool.save();

        // Cập nhật Tool cha
        parent.hasSubTools = true;
        await parent.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: parentTool,
            subTool: subTool._id,
            employee: parent.assignedTo || req.body.employeeId || req.user.id,
            action: 'Thêm SubTool',
            condition: subTool.condition,
            notes: `Thêm ${subToolType}: ${name}`,
            performedBy: req.user.id
        });
        await history.save();

        const populatedSubTool = await SubTool.findById(subTool._id)
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code');

        res.status(201).json({
            success: true,
            message: 'Tạo SubTool thành công',
            data: populatedSubTool
        });
    } catch (error) {
        console.error('Create sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Cập nhật SubTool
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Không cho phép thay đổi parentTool
        delete updateData.parentTool;

        const subTool = await SubTool.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        )
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate({
                path: 'assignedTo',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            });

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        res.json({
            success: true,
            message: 'Cập nhật SubTool thành công',
            data: subTool
        });
    } catch (error) {
        console.error('Update sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa SubTool
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;

        const subTool = await SubTool.findById(id);
        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        // Kiểm tra có components bên trong không
        const Component = require('../models/Component');
        const componentCount = await Component.countDocuments({ subTool: id });

        if (componentCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Không thể xóa. SubTool này có ${componentCount} linh kiện bên trong. Vui lòng xóa các linh kiện trước.`
            });
        }

        const parentId = subTool.parentTool;
        await SubTool.findByIdAndDelete(id);

        // Kiểm tra còn SubTool nào khác không
        const remainingSubTools = await SubTool.countDocuments({ parentTool: parentId });
        if (remainingSubTools === 0) {
            await Tool.findByIdAndUpdate(parentId, { hasSubTools: false });
        }

        res.json({
            success: true,
            message: 'Xóa SubTool thành công'
        });
    } catch (error) {
        console.error('Delete sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Giao SubTool cho nhân viên
exports.assign = async (req, res) => {
    try {
        const { subToolId, employeeId, condition, notes } = req.body;

        const subTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name');

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        const Employee = require('../models/Employee');
        const employee = await Employee.findById(employeeId);
        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên'
            });
        }

        subTool.assignedTo = employeeId;
        subTool.assignedDate = new Date();
        subTool.status = 'Đang sử dụng';
        if (condition) subTool.condition = condition;
        await subTool.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: subTool.parentTool._id,
            subTool: subToolId,
            employee: employeeId,
            action: 'Giao',
            condition: subTool.condition,
            notes: notes || `Giao ${subTool.subToolType} cho ${employee.name}`,
            performedBy: req.user.id
        });
        await history.save();

        const updatedSubTool = await SubTool.findById(subToolId)
            .populate({
                path: 'assignedTo',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate('parentTool', 'code name');

        res.json({
            success: true,
            message: 'Giao SubTool thành công',
            data: updatedSubTool
        });
    } catch (error) {
        console.error('Assign sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Thu hồi SubTool
exports.revoke = async (req, res) => {
    try {
        const { subToolId, condition, notes } = req.body;

        const subTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name')
            .populate('assignedTo', 'name');

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        if (!subTool.assignedTo) {
            return res.status(400).json({
                success: false,
                message: 'SubTool chưa được giao cho ai'
            });
        }

        const employeeId = subTool.assignedTo._id;
        const employeeName = subTool.assignedTo.name;

        subTool.assignedTo = null;
        subTool.assignedDate = null;
        subTool.status = 'Khả dụng';
        if (condition) subTool.condition = condition;
        await subTool.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: subTool.parentTool._id,
            subTool: subToolId,
            employee: employeeId,
            action: 'Thu hồi',
            condition: subTool.condition,
            notes: notes || `Thu hồi ${subTool.subToolType} từ ${employeeName}`,
            performedBy: req.user.id
        });
        await history.save();

        const updatedSubTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name');

        res.json({
            success: true,
            message: 'Thu hồi SubTool thành công',
            data: updatedSubTool
        });
    } catch (error) {
        console.error('Revoke sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

module.exports = exports;