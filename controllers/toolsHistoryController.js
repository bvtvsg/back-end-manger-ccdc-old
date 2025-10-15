const ToolHistory = require('../models/toolhistory.model');
const Tool = require('../models/tool.model');
const Employee = require('../models/employee.model');

exports.getAllHistory = async (req, res) => {
    try {
        const { toolId, employeeId, action, startDate, endDate, page = 1, limit = 50 } = req.query;

        const filter = {};

        if (toolId) filter.tool = toolId;
        if (employeeId) filter.employee = employeeId;
        if (action) filter.action = action;

        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) filter.createdAt.$gte = new Date(startDate);
            if (endDate) filter.createdAt.$lte = new Date(endDate);
        }

        const skip = (page - 1) * limit;

        const histories = await ToolHistory.find(filter)
            .populate('tool', 'code name brand model serialNumber')
            .populate({
                path: 'employee',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate('performedBy', 'name email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit))
            .lean()

        const total = await ToolHistory.countDocuments(filter);

        res.json({
            success: true,
            data: histories,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / limit)
            }
        })
    } catch (error) {
        console.error('Get all history error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.getHistoryById = async (req, res) => {
    try {
        const { id } = req.params;

        const history = await ToolHistory.findById(id)
            .populate('tool', 'code name brand model serialNumber category branch')
            .populate({
                path: 'tool',
                populate: [
                    { path: 'category', select: 'name' },
                    { path: 'branch', select: 'name code' }
                ]
            })
            .populate({
                path: 'employee',
                select: 'name email department position',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })
            .populate('performedBy', 'name email role')
            // 🔧 FIX: Populate upgradeInfo nếu có
            .populate('upgradeInfo.oldComponent', 'code name componentType')
            .populate('upgradeInfo.newComponent', 'code name componentType')
            .lean();

        if (!history) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch sử'
            });
        }

        res.json({
            success: true,
            data: history
        });
    } catch (error) {
        console.error('Get history by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.getHistoryByTool = async (req, res) => {
    try {
        const { toolId } = req.params;

        const tool = await Tool.findById(toolId);
        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ'
            });
        }

        const histories = await ToolHistory.find({ tool: toolId })
            .populate({
                path: 'employee',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })
            .populate('performedBy', 'email name')
            // 🔧 FIX: Thêm populate upgradeInfo
            .populate('upgradeInfo.oldComponent', 'code name componentType')
            .populate('upgradeInfo.newComponent', 'code name componentType')
            .sort({ createdAt: -1 })
            .lean()

        res.json({
            success: true,
            data: histories,
            tool: {
                _id: tool._id,
                code: tool.code,
                name: tool.name
            }
        });

    } catch (error) {
        console.error('Get history by tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.getHistoryByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const employee = await Employee.findById(employeeId);

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên'
            });
        }

        const histories = await ToolHistory.find({ employee: employeeId })
            .populate('tool', 'code name brand model serialNumber')
            .populate('performedBy', 'name email')
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            data: histories,
            employee: {
                _id: employee._id,
                name: employee.name,
                position: employee.position
            }
        })
    } catch (error) {
        console.error('Get history by employee error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.createHistory = async (req, res) => {
    try {
        const { toolId, employeeId, action, condition, notes, upgradeInfo } = req.body;

        if (!toolId || !employeeId || !action) {
            return res.status(400).json({ // 🔧 FIX: 400 thay vì 404
                success: false,
                message: 'toolId, employeeId, action là bắt buộc'
            });
        }

        const tool = await Tool.findById(toolId);
        const employee = await Employee.findById(employeeId);

        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ'
            });
        }

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên'
            });
        }

        const history = new ToolHistory({
            tool: toolId,
            employee: employeeId,
            action,
            condition: condition || 'Tốt',
            notes,
            upgradeInfo, // 🔧 FIX: Thêm upgradeInfo
            performedBy: req.user.id
        });

        await history.save();

        const populateHistory = await ToolHistory.findById(history._id)
            .populate('tool', 'code name brand model')
            .populate({
                path: 'employee',
                select: 'name position',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })
            .populate('performedBy', 'name email')
            // 🔧 FIX: Populate upgradeInfo
            .populate('upgradeInfo.oldComponent', 'code name componentType')
            .populate('upgradeInfo.newComponent', 'code name componentType')
            .lean();

        res.status(201).json({
            success: true,
            message: 'Tạo lịch sử thành công',
            data: populateHistory
        })
    } catch (error) {
        console.error('Create history error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.updateHistory = async (req, res) => {
    try {
        const { id } = req.params;
        const { condition, notes } = req.body;

        const history = await ToolHistory.findById(id);

        // 🔴 FIX: Sửa logic ngược
        if (!history) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch sử'
            });
        }

        const updateData = {};

        if (condition) updateData.condition = condition;
        if (notes !== undefined) updateData.notes = notes; // 🔧 FIX: Cho phép notes = ""

        await ToolHistory.findByIdAndUpdate(id, updateData, { new: true });

        const updatedHistory = await ToolHistory.findById(id)
            .populate('tool', 'code name brand model')
            .populate({
                path: 'employee',
                select: 'name position',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })
            .populate('performedBy', 'name email')
            // 🔧 FIX: Populate upgradeInfo
            .populate('upgradeInfo.oldComponent', 'code name componentType')
            .populate('upgradeInfo.newComponent', 'code name componentType')
            .lean();

        res.json({
            success: true,
            message: 'Cập nhật lịch sử thành công',
            data: updatedHistory
        })
    } catch (error) {
        console.error('Update history error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}


exports.deleteHistory = async (req, res) => {
    try {
        const { id } = req.params;

        const history = await ToolHistory.findById(id);

        if (!history) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy lịch sử'
            });
        }

        // Chỉ admin mới được xóa
        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Chỉ admin mới có quyền xóa lịch sử'
            });
        }

        await ToolHistory.findByIdAndDelete(id);

        res.json({
            success: true,
            message: 'Xóa lịch sử thành công'
        });
    } catch (error) {
        console.error('Delete history error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};


exports.getHistoryStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const filter = {};
        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) filter.createdAt.$gte = new Date(startDate);
            if (endDate) filter.createdAt.$lte = new Date(endDate);
        }

        const stats = await ToolHistory.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: '$action',
                    count: { $sum: 1 }
                }
            }
        ]);

        const totalHistory = await ToolHistory.countDocuments(filter);

        const recentHistory = await ToolHistory.find(filter)
            .populate('tool', 'code name')
            .populate('employee', 'name')
            .populate('performedBy', 'name')
            .sort({ createdAt: -1 })
            .limit(10)
            .lean();

        res.json({
            success: true,
            data: {
                total: totalHistory,
                byAction: stats,
                recent: recentHistory
            }
        });
    } catch (error) {
        console.error('Get history stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// 🔧 FIX: Sửa lại hoàn toàn function này
exports.getUpgradeHistory = async (req, res) => {
    try {
        const { toolId, componentType } = req.query;

        const filter = {
            action: { $in: ['Nâng cấp linh kiện', 'Thêm linh kiện', 'Gỡ linh kiện'] }
        };

        if (toolId) filter.tool = toolId;
        // 🔧 FIX: Filter theo componentType trong upgradeInfo
        if (componentType) filter['upgradeInfo.componentType'] = componentType;

        const histories = await ToolHistory.find(filter)
            .populate('tool', 'code name')
            .populate({
                path: 'upgradeInfo.oldComponent',
                select: 'code name componentType' // 🔧 SubTool fields
            })
            .populate({
                path: 'upgradeInfo.newComponent',
                select: 'code name componentType' // 🔧 SubTool fields
            })
            .populate({
                path: 'employee',
                select: 'name position',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })
            .populate('performedBy', 'name email')
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            data: histories,
            count: histories.length
        });
    } catch (error) {
        console.error('Get upgrade history error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// 🔧 FIX: Sửa lại timeline
exports.getToolTimeline = async (req, res) => {
    try {
        const { toolId } = req.params;

        const timeline = await ToolHistory.find({ tool: toolId })
            .populate({
                path: 'upgradeInfo.oldComponent',
                select: 'code name componentType'
            })
            .populate({
                path: 'upgradeInfo.newComponent',
                select: 'code name componentType'
            })
            .populate({
                path: 'employee',
                select: 'name position',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })
            .populate('performedBy', 'name')
            .sort({ createdAt: 1 }) // Sắp xếp từ cũ đến mới
            .lean();

        // Nhóm theo năm
        const groupedByYear = {};
        timeline.forEach(item => {
            const year = new Date(item.createdAt).getFullYear();
            if (!groupedByYear[year]) {
                groupedByYear[year] = [];
            }
            groupedByYear[year].push(item);
        });

        res.json({
            success: true,
            data: {
                timeline,
                groupedByYear
            },
            summary: {
                totalEvents: timeline.length,
                upgrades: timeline.filter(t => t.action === 'Nâng cấp linh kiện').length,
                additions: timeline.filter(t => t.action === 'Thêm linh kiện').length,
                removals: timeline.filter(t => t.action === 'Gỡ linh kiện').length,
                maintenance: timeline.filter(t => t.action === 'Bảo dưỡng').length
            }
        });
    } catch (error) {
        console.error('Get tool timeline error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};