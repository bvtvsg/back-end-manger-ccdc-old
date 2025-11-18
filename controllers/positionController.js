const Position = require('../models/position.model');
const Department = require('../models/department.model');
const Employee = require('../models/employee.model');

exports.createPosition = async (req, res) => {
    try {
        const { name, department, isActive } = req.body;

        const departmentExists = await Department.findById(department);

        if (!department || !departmentExists) {
            return res.status(400).json({
                success: false,
                message: 'Phòng ban không tồn tại',
            });
        }

        const existingPosition = await Position.findOne({
            name: name.trim(),
            department
        });

        if (existingPosition) {
            return res.status(400).json({
                success: false,
                message: 'Chức vụ đã tồn tại trong phòng ban này',
            });
        }

        const position = await Position.create({
            name: name.trim(),
            department,
            isActive: isActive !== undefined ? isActive : true,
        });

        const populatePosition = await Position.findById(position._id)
            .populate('department', 'name');

        res.status(200).json({
            success: true,
            message: 'Tạo chức vụ thành công',
            data: populatePosition
        })
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu không hợp lệ',
                error: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: 'Lỗi khi tạo chức vụ',
            error: error.message
        });
    }
};

exports.getAllPositions = async (req, res) => {
    try {
        const { department, isActive, page = 1, limit = 10 } = req.query;
        const filter = {};

        if (department) filter.department = department;
        if (isActive !== undefined) filter.isActive = isActive === 'true';

        const skip = (page - 1) * limit;

        const positions = await Position.find(filter)
            .populate('department', 'name')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))

        const total = await Position.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: positions,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách chức vụ',
            error: error.message
        });
    }
};

exports.getPositionById = async (req, res) => {
    try {
        const position = await Position.findById(req.params.id)
            .populate('department', 'name')

        if (!position) {
            return res.status(404).json({
                success: false,
                message: 'Chức vụ không tồn tại'
            });
        }
        res.status(200).json({ success: true, data: position });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy thông tin chức vụ',
            error: error.message
        });
    }
};

exports.updatePosition = async (req, res) => {
    try {
        const { name, department, isActive } = req.body;

        const position = await Position.findById(req.params.id);

        if (!position) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy chức vụ'
            });
        }

        if (department && department !== position.department.toString()) {
            const departmentExists = await Department.findById(department);
            if (!departmentExists) {
                return res.status(400).json({
                    success: false,
                    message: 'Phòng ban không tồn tại'
                })
            }
        }

        if (name || department) {
            const checkName = name ? name.trim() : position.name;
            const checkDepartment = department || position.department;

            const existingPosition = await Position.findOne({
                name: checkName,
                department: checkDepartment,
                _id: { $ne: req.params.id }
            });

            if (existingPosition) {
                return res.status(400).json({
                    success: false,
                    message: 'Chức vụ đã tồn tại trong phòng ban này',
                });
            }
        }

        if (name) position.name = name.trim();
        if (department) position.department = department;
        if (isActive !== undefined) position.isActive = isActive;

        await position.save();

        const updatedPosition = await Position.findById(position._id)
            .populate('department', 'name')

        res.status(200).json({
            success: true,
            message: 'Cập nhật chức vụ thành công',
            data: updatedPosition,
        });
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu không hợp lệ',
                error: error.message
            });
        }

        res.status(500).json({
            success: false,
            message: 'Lỗi khi cập nhật chức vụ',
            error: error.message
        });
    }
};

exports.deletePosition = async (req, res) => {
    try {
        const position = await Position.findById(req.params.id);

        if (!position) {
            return res.status(400).json({
                success: false,
                message: 'Không tìm thấy chức vụ'
            });
        }

        const employeeCount = await Employee.countDocuments({ position: req.params.id });

        if (employeeCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Không thể xoá. Có ${employeeCount} nhân viên đang giữ chức vụ này`,
            });
        }

        await position.deleteOne();

        res.status(200).json({
            success: true,
            message: 'Xoá chức vụ thành công'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi khi xóa chức vụ',
            error: error.message
        });
    }
};

exports.togglePositionStatus = async (req, res) => {
    try {
        const position = await Position.findById(req.params.id);

        if (!position) {
            return res.status(400).json({
                success: false,
                message: 'Không tìm thấy chức vụ',
            });
        }

        position.isActive = !position.isActive;
        await position.save();

        res.status(200).json({
            success: true,
            message: `${position.isActive ? 'Kích hoạt' : 'Vô hiệu hoá'} chức vụ thành công`,
            data: position,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi khi thay đổi trạng thái chức vụ',
            error: error.message
        });
    }
}

exports.getPositionByDepartment = async (req, res) => {
    try {
        const positions = await Position.find({
            department: req.params.departmentId,
            isActive: true
        })
            .populate('department', 'name')
            .sort({ createdAt: -1 })

        res.status(200).json({
            success: true,
            data: positions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Lỗi khi lấy danh sách chức vụ theo phòng ban',
            error: error.message
        });
    }
}