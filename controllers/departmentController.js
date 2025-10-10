const Department = require('../models/department.model');

exports.addDepartment = async (req, res) => {
    try {
        const { name, branch, manager } = req.body;

        const existing = await Department.findOne({ name, branch });

        if (existing) {
            return res.status(400).json({
                success: false,
                message: 'Phòng ban này đã tồn tại'
            });
        }

        const departments = new Department({ name, branch, manager });
        await departments.save();

        res.status(201).json({
            success: true,
            message: 'Thêm phòng ban thành công',
            data: departments
        })
    } catch (error) {
        console.error('AddDepartment error:', error);
        const message = error.errors ? Object.values(error.errors).map(e => e.message).join(', ') : error.message;
        res.status(400).json({ success: false, message });
    }
};

exports.getAllDepartment = async (req, res) => {
    try {
        const { branch } = req.query;
        const query = {};
        if (branch) query.branch = branch;

        const departments = await Department.find(query)
            .populate('branch', 'name')
            .populate('manager', 'name email');
        res.json({ success: true, data: departments });
    } catch (error) {
        console.error('GetAllDepartments error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};

exports.getDepartmentById = async (req, res) => {
    try {
        const department = await Department.findById(req.params.id)
            .populate('branch', 'name')
            .populate('manager', 'name email');
        if (!department) {
            return res.status(404).json({ success: false, message: 'Phòng ban không tồn tại' });
        }
        res.json({ success: true, data: department });
    } catch (error) {
        console.error('GetDepartmentById error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};

exports.updateDepartment = async (req, res) => {
    try {
        const department = await Department.findById(req.params.id);
        if (!department) {
            return res.status(404).json({ success: false, message: 'Phòng ban không tồn tại' });
        }

        Object.assign(department, req.body);
        await department.save();

        res.json({ success: true, message: 'Cập nhật phòng ban thành công', data: department });
    } catch (error) {
        console.error('UpdateDepartment error:', error);
        const message = error.errors ? Object.values(error.errors).map(e => e.message).join(', ') : error.message;
        res.status(400).json({ success: false, message });
    }
};


exports.deleteDepartment = async (req, res) => {
    try {
        const department = await Department.findByIdAndDelete(req.params.id);
        if (!department) {
            return res.status(404).json({ success: false, message: 'Phòng ban không tồn tại' });
        }
        res.json({ success: true, message: 'Xóa phòng ban thành công' });
    } catch (error) {
        console.error('DeleteDepartment error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};
