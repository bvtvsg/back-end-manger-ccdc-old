const Employee = require('../models/employee.model');
const XLSX = require('xlsx');
const multer = require('multer');
const Position = require('../models/position.model');

const upload = multer({ storage: multer.memoryStorage() });

exports.exportToExcel = async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate('position branch department', 'name')
      .lean();

    const formatted = employees.map(emp => ({
      'Mã NV': emp.code,
      'Họ tên': emp.name,
      'Chức vụ': emp.position?.name || '',
      'Chi nhánh': emp.branch?.name || '',
      'Phòng ban': emp.department?.name || '',
      'Điện thoại': emp.phone || '',
      'Email': emp.email || '',
      'Địa chỉ': emp.address || ''
    }));

    const ws = XLSX.utils.json_to_sheet(formatted);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Nhân viên');

    const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });

    res.setHeader('Content-Disposition', 'attachment; filename=employees.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.importFromExcel = [
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Chưa chọn file' });

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

      const employees = sheet.map(row => ({
        code: row['Mã NV'],
        name: row['Họ tên'],
        position: row['Chức vụ'],
        branch : row['Chi nhánh'],
        department : row['Phòng ban'],
        phone: row['Điện thoại'],
        email: row['Email'],
        address: row['Địa chỉ']
      }));

      await Employee.insertMany(employees);
      res.json({ message: 'Import thành công', count: employees.length });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  }
];


exports.getAllEmployees = async (req, res) => {
  try {
    const { branchId, department, position, isActive, page = 1, limit = 50 } = req.query;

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

    if (position !== undefined) {
      query.position = position;
    }


    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Employee.countDocuments(query);

    let employees = await Employee.find(query)
      .populate('branch', 'name')
      .populate('department', 'name')
      .populate('position', 'name')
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

    const matchingPostions = await Position.find({
      name : {$regex : keyword, $options : 'i'}
    }).select('_id');

    const positionIds = matchingPostions.map(p=>p._id);

    let query = {
      $or: [
        { code: { $regex: keyword, $options: 'i' } },
        { name: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } },
        { position: { $in: positionIds } }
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
      .populate('position')
      .limit(50);


    // if (keyword) {
    //   employees = employees.filter(emp => {
    //     const mathchesBasic = 
    //       emp.code?.toLowerCase().includes(keyword.toLowerCase()) ||
    //       emp.name?.toLowerCase().includes(keyword.toLowerCase()) ||
    //       emp.email?.toLowerCase().includes(keyword.toLowerCase());

    //       const mathchesPosition = emp.position?.name?.toLowerCase().includes(keyword.toLowerCase());

    //       return mathchesBasic || mathchesPosition;
    //   })
    // }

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
    const { code } = req.body;

    if (req.user.role === 'manager') {
      if (!req.user.branchId) {
        return res.status(400).json({
          success: false,
          message: 'Bạn chưa được gán chi nhánh'
        });
      }
      req.body.branch = req.user.branchId;
    }

    const existingEmployee = await Employee.findOne({
      $or: [{ code }]
    });

    if (existingEmployee) {
      return res.status(400).json({
        success: false,
        message: 'Mã nhân viên đã tồn tại'
      });
    }

    // Validate branch exists
    if (!req.body.branch) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn chi nhánh'
      });
    }

    if (!req.body.department) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn phòng ban'
      });
    }

    const newEmployee = new Employee(req.body);
    await newEmployee.save();

    const employee = await Employee.findById(newEmployee._id)
      .populate('branch', 'name')
      .populate('department', 'name')
      .populate('position', 'name')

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
    )
      .populate('branch', 'name')
      .populate('department', 'name')
      .populate('position', 'name')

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