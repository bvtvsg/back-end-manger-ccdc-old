const Employee = require('../models/employee.model');

exports.getAllEmployees = async (req, res) => {
  try {
    const { branchId, department, isActive, page = 1, limit = 50 } = req.query;
    
    let query = {};
    
    // Manager chỉ xem được nhân viên trong chi nhánh của mình
    if (req.user.role === 'manager' && req.user.branchId) {
      query.branch = req.user.branchId;
    } else if (branchId) {
      // Admin có thể filter theo chi nhánh
      query.branch = branchId;
    }

    // Filter theo phòng ban
    if (department) {
      query.department = department;
    }

    // Filter theo trạng thái
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Employee.countDocuments(query);

    let employees = await Employee.find(query)
      .populate('branch')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // User thường không xem được lương
    if (req.user.role === 'user') {
      employees = employees.map(emp => {
        const empObj = emp.toObject();
        delete empObj.salary;
        return empObj;
      });
    }

    res.json({
      success: true,
      count: employees.length,
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      data: employees
    });
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id).populate('branch');
    
    if (!employee) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy nhân viên' 
      });
    }

    // Manager chỉ xem được nhân viên trong chi nhánh của mình
    if (req.user.role === 'manager' && req.user.branchId) {
      if (employee.branch._id.toString() !== req.user.branchId.toString()) {
        return res.status(403).json({ 
          success: false,
          message: 'Bạn không có quyền xem nhân viên chi nhánh khác' 
        });
      }
    }

    // User không xem được lương
    if (req.user.role === 'user') {
      const empObj = employee.toObject();
      delete empObj.salary;
      return res.json({
        success: true,
        data: empObj
      });
    }

    res.json({
      success: true,
      data: employee
    });
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.searchEmployees = async (req, res) => {
  try {
    const { keyword } = req.params;
    const { branchId } = req.query;
    
    let query = {
      $or: [
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { department: { $regex: keyword, $options: 'i' } },
        { position: { $regex: keyword, $options: 'i' } }
      ]
    };

    // Manager chỉ search trong chi nhánh của mình
    if (req.user.role === 'manager' && req.user.branchId) {
      query.branch = req.user.branchId;
    } else if (branchId) {
      query.branch = branchId;
    }

    let employees = await Employee.find(query)
      .populate('branch')
      .limit(50);

    // User không xem được lương
    if (req.user.role === 'user') {
      employees = employees.map(emp => {
        const empObj = emp.toObject();
        delete empObj.salary;
        return empObj;
      });
    }

    res.json({
      success: true,
      count: employees.length,
      data: employees
    });
  } catch (error) {
    console.error('Search employees error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.createEmployee = async (req, res) => {
  try {
    // Manager chỉ thêm được nhân viên vào chi nhánh của mình
    if (req.user.role === 'manager') {
      if (!req.user.branchId) {
        return res.status(400).json({ 
          success: false,
          message: 'Bạn chưa được gán chi nhánh' 
        });
      }
      req.body.branch = req.user.branchId;
    }

    // Validate branch exists
    if (!req.body.branch) {
      return res.status(400).json({ 
        success: false,
        message: 'Vui lòng chọn chi nhánh' 
      });
    }

    const newEmployee = new Employee(req.body);
    await newEmployee.save();
    
    const employee = await Employee.findById(newEmployee._id).populate('branch');
    
    res.status(201).json({
      success: true,
      message: 'Tạo nhân viên thành công',
      data: employee
    });
  } catch (error) {
    console.error('Create employee error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.updateEmployee = async (req, res) => {
  try {
    const existingEmployee = await Employee.findById(req.params.id);
    
    if (!existingEmployee) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy nhân viên' 
      });
    }

    // Manager chỉ sửa được nhân viên trong chi nhánh của mình
    if (req.user.role === 'manager') {
      if (existingEmployee.branch.toString() !== req.user.branchId.toString()) {
        return res.status(403).json({ 
          success: false,
          message: 'Bạn không có quyền sửa nhân viên chi nhánh khác' 
        });
      }
      
      // Manager không được đổi chi nhánh
      if (req.body.branch && req.body.branch !== req.user.branchId.toString()) {
        return res.status(403).json({ 
          success: false,
          message: 'Bạn không có quyền chuyển nhân viên sang chi nhánh khác' 
        });
      }
    }

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('branch');

    res.json({
      success: true,
      message: 'Cập nhật nhân viên thành công',
      data: employee
    });
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy nhân viên' 
      });
    }

    // Soft delete - đánh dấu isActive = false
    employee.isActive = false;
    await employee.save();

    res.json({
      success: true,
      message: 'Xóa nhân viên thành công'
    });
  } catch (error) {
    console.error('Delete employee error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};

exports.permanentDeleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    
    if (!employee) {
      return res.status(404).json({ 
        success: false,
        message: 'Không tìm thấy nhân viên' 
      });
    }

    res.json({
      success: true,
      message: 'Xóa vĩnh viễn nhân viên thành công'
    });
  } catch (error) {
    console.error('Permanent delete employee error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Lỗi server', 
      error: error.message 
    });
  }
};