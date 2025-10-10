const Branch = require('../models/branch.model');
const Employee = require('../models/employee.model');
const User = require('../models/user.model');

const seedData = async () => {
    try {
            const userCount = await User.countDocuments();
    
    if (userCount > 0) {
      console.log('ℹ️  Dữ liệu đã tồn tại, bỏ qua khởi tạo');
      return;
    }

    console.log('🔄 Đang khởi tạo dữ liệu mẫu...');
    
    // 1. Tạo chi nhánh
    const branches = await Branch.insertMany([
      {
        code: 'HN',
        name: 'Chi nhánh Hà Nội',
        address: '123 Đường Láng, Đống Đa, Hà Nội',
        phone: '024-12345678',
        email: 'hanoi@company.com',
        manager: 'Nguyễn Văn A'
      },
      {
        code: 'HCM',
        name: 'Chi nhánh Hồ Chí Minh',
        address: '456 Nguyễn Huệ, Quận 1, TP.HCM',
        phone: '028-87654321',
        email: 'hcm@company.com',
        manager: 'Trần Thị B'
      },
      {
        code: 'DN',
        name: 'Chi nhánh Đà Nẵng',
        address: '789 Lê Duẩn, Hải Châu, Đà Nẵng',
        phone: '0236-3456789',
        email: 'danang@company.com',
        manager: 'Lê Văn C'
      },
      {
        code: 'CT',
        name: 'Chi nhánh Cần Thơ',
        address: '321 Trần Hưng Đạo, Ninh Kiều, Cần Thơ',
        phone: '0292-9876543',
        email: 'cantho@company.com',
        manager: 'Phạm Thị D'
      }
    ]);

    console.log(`✅ Đã tạo ${branches.length} chi nhánh`);

    const managerHN = new User({
      username: 'manager_hn',
      password: 'manager123',
      role: 'manager',
      name: 'Nguyễn Văn Quản lý',
      email: 'manager.hn@company.com',
      phone: '0901111111',
      branch: branches[0]._id
    });
    await managerHN.save();

    const managerHCM = new User({
      username: 'manager_hcm',
      password: 'manager123',
      role: 'manager',
      name: 'Trần Thị Quản lý',
      email: 'manager.hcm@company.com',
      phone: '0902222222',
      branch: branches[1]._id
    });
    await managerHCM.save();

    const normalUser = new User({
      username: 'user',
      password: 'user123',
      role: 'user',
      name: 'Lê Văn Nhân viên',
      email: 'user@company.com',
      phone: '0903333333',
      branch: branches[0]._id
    });
    await normalUser.save();

    console.log('✅ Đã tạo 4 tài khoản người dùng');

    // 3. Tạo nhân viên
    const employees = await Employee.insertMany([
      // Chi nhánh Hà Nội
      { 
        name: 'Nguyễn Văn An', 
        position: 'Giám đốc kinh doanh', 
        department: 'Kinh doanh',
        branch: branches[0]._id,
        phone: '0901234567', 
        email: 'an.nguyen@company.com',
        address: 'Hà Nội',
        dateOfBirth: new Date('1985-05-15'),
        identityCard: '001085012345',
        joinDate: new Date('2020-01-15')
      },
      { 
        name: 'Trần Thị Bình', 
        position: 'Kế toán trưởng', 
        department: 'Kế toán',
        branch: branches[0]._id,
        phone: '0907654321', 
        email: 'binh.tran@company.com',
        address: 'Hà Nội',
        dateOfBirth: new Date('1990-08-20'),
        identityCard: '001090023456',
        joinDate: new Date('2020-03-01')
      },
      { 
        name: 'Lê Hoàng Cường', 
        position: 'Trưởng phòng IT', 
        department: 'IT',
        branch: branches[0]._id,
        phone: '0912345678', 
        email: 'cuong.le@company.com',
        address: 'Hà Nội',
        dateOfBirth: new Date('1988-12-10'),
        identityCard: '001088034567',
        joinDate: new Date('2019-06-01')
      },
      
      // Chi nhánh HCM
      { 
        name: 'Phạm Thị Dung', 
        position: 'Trưởng phòng nhân sự', 
        department: 'Nhân sự',
        branch: branches[1]._id,
        phone: '0923456789', 
        email: 'dung.pham@company.com',
        address: 'TP.HCM',
        dateOfBirth: new Date('1987-03-25'),
        identityCard: '079087045678',
        joinDate: new Date('2020-02-15')
      },
      { 
        name: 'Hoàng Văn Em', 
        position: 'Marketing Manager', 
        department: 'Marketing',
        branch: branches[1]._id,
        phone: '0934567890', 
        email: 'em.hoang@company.com',
        address: 'TP.HCM',
        salary: 23000000,
        dateOfBirth: new Date('1992-07-08'),
        identityCard: '079092056789',
        joinDate: new Date('2021-01-10')
      },
      { 
        name: 'Võ Thị Phương', 
        position: 'Nhân viên kinh doanh', 
        department: 'Kinh doanh',
        branch: branches[1]._id,
        phone: '0945678901', 
        email: 'phuong.vo@company.com',
        address: 'TP.HCM',
        dateOfBirth: new Date('1995-11-30'),
        identityCard: '079095067890',
        joinDate: new Date('2021-09-01')
      },
      
      // Chi nhánh Đà Nẵng
      { 
        name: 'Đặng Văn Giang', 
        position: 'Nhân viên IT', 
        department: 'IT',
        branch: branches[2]._id,
        phone: '0956789012', 
        email: 'giang.dang@company.com',
        address: 'Đà Nẵng',
        salary: 16000000,
        dateOfBirth: new Date('1993-04-18'),
        identityCard: '048093078901',
        joinDate: new Date('2021-05-15')
      },
      { 
        name: 'Bùi Thị Hoa', 
        position: 'Nhân viên kế toán', 
        department: 'Kế toán',
        branch: branches[2]._id,
        phone: '0967890123', 
        email: 'hoa.bui@company.com',
        address: 'Đà Nẵng',
        dateOfBirth: new Date('1994-09-22'),
        identityCard: '048094089012',
        joinDate: new Date('2022-01-20')
      },
      
      // Chi nhánh Cần Thơ
      { 
        name: 'Ngô Văn Khoa', 
        position: 'Nhân viên kinh doanh', 
        department: 'Kinh doanh',
        branch: branches[3]._id,
        phone: '0978901234', 
        email: 'khoa.ngo@company.com',
        address: 'Cần Thơ',
        dateOfBirth: new Date('1996-01-05'),
        identityCard: '092096090123',
        joinDate: new Date('2022-03-01')
      }
    ]);

    console.log(`✅ Đã tạo ${employees.length} nhân viên`);

    console.log('\n🎉 Khởi tạo dữ liệu mẫu thành công!\n');
    console.log('=== 🔑 THÔNG TIN ĐĂNG NHẬP ===');
    console.log('👨‍💼 Admin:');
    console.log('   - Username: admin');
    console.log('   - Password: admin123');
    console.log('\n👔 Manager Hà Nội:');
    console.log('   - Username: manager_hn');
    console.log('   - Password: manager123');
    console.log('\n👔 Manager HCM:');
    console.log('   - Username: manager_hcm');
    console.log('   - Password: manager123');
    console.log('\n👤 User:');
    console.log('   - Username: user');
    console.log('   - Password: user123');
    console.log('============================\n');
    } catch (error) {
        console.error('❌ Lỗi khởi tạo dữ liệu:', error);
    }
};

module.exports = seedData;