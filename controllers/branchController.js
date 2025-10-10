const Branch = require('../models/branch.model');
const Employee = require('../models/employee.model');

exports.getAllBranches = async (req, res) => {
    try {
        const { isActive } = req.query;

        const query = {};

        if (isActive !== undefined) {
            query.isActive = isActive === 'true';
        }

        const branches = await Branch.find(query).sort({ code: 1 });

        res.json({
            success: true,
            count: branches.length,
            data: branches
        });

    } catch (error) {
        console.error('Get branches error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.getBranchById = async (req, res) => {
    try {
        const branch = await Branch.findById(req.params.id);

        if (!branch) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy chi nhánh'
            });
        }

        res.json({
            success: true,
            data: branch
        });
    } catch (error) {
        console.error('Get branch error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.createBranch = async (req, res) => {
  try {
    const newBranch = new Branch(req.body);
    await newBranch.save();
    
    res.status(201).json({
      success: true,
      message: 'Tạo chi nhánh thành công',
      data: newBranch
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false,
        message: 'Mã chi nhánh đã tồn tại' 
      });
    }
    
    console.error('Create branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.updateBranch = async (req, res) => {
  try {
    const branch = await Branch.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    );

    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy chi nhánh' 
      });
    }

    res.json({
      success: true,
      message: 'Cập nhật chi nhánh thành công',
      data: branch
    });
  } catch (error) {
    console.error('Update branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.deleteBranch = async (req, res) => {
  try {
    // Kiểm tra xem có nhân viên nào thuộc chi nhánh này không
    const employeeCount = await Employee.countDocuments({ 
      branch: req.params.id,
      isActive: true 
    });
    
    if (employeeCount > 0) {
      return res.status(400).json({ 
        success: false,
        message: `Không thể xóa chi nhánh vì còn ${employeeCount} nhân viên đang làm việc tại đây` 
      });
    }

    const branch = await Branch.findByIdAndDelete(req.params.id);
    
    if (!branch) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy chi nhánh' 
      });
    }

    res.json({
      success: true,
      message: 'Xóa chi nhánh thành công'
    });
  } catch (error) {
    console.error('Delete branch error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};