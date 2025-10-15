const SubTool = require('../models/subTool.model');
const Tool = require('../models/tool.model');
const ToolHistory = require('../models/toolhistory.model');

// Nâng cấp linh kiện (có lưu lịch sử)
exports.upgradeComponent = async (req, res) => {
    try {
        const { oldComponentId, newComponentData, upgradeReason } = req.body;

        // Tìm linh kiện cũ
        const oldComponent = await SubTool.findById(oldComponentId)
            .populate('parentTool', 'code name assignedTo');

        if (!oldComponent) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện cũ'
            });
        }

        // Lưu thông số cũ
        const oldSpecs = {
            brand: oldComponent.brand,
            model: oldComponent.model,
            ...oldComponent.specifications?.toObject()
        };

        // Tạo linh kiện mới
        const newComponent = new SubTool({
            ...newComponentData,
            parentTool: oldComponent.parentTool._id,
            category: oldComponent.category,
            branch: oldComponent.branch,
            componentType: oldComponent.componentType,
            slot: oldComponent.slot,
            position: oldComponent.position,
            assignedTo: oldComponent.assignedTo,
            assignedDate: oldComponent.assignedDate,
            upgradedFrom: oldComponentId,
            upgradeDate: new Date(),
            status: 'Đang sử dụng'
        });

        await newComponent.save();

        // Lưu thông số mới
        const newSpecs = {
            brand: newComponent.brand,
            model: newComponent.model,
            ...newComponent.specifications?.toObject()
        };

        // Cập nhật linh kiện cũ
        const oldCondition = oldComponent.condition;
        oldComponent.status = 'Đã nâng cấp';
        oldComponent.upgradedTo = newComponent._id;
        oldComponent.upgradeDate = new Date();
        oldComponent.assignedTo = null;
        oldComponent.assignedDate = null;
        await oldComponent.save();

        // Tính chênh lệch giá và hiệu năng
        const costDifference = (newComponent.purchasePrice || 0) - (oldComponent.purchasePrice || 0);
        const oldPerformance = oldComponent.performance?.benchmarkScore || 0;
        const newPerformance = newComponent.performance?.benchmarkScore || 0;
        const performanceGain = oldPerformance > 0
            ? Math.round(((newPerformance - oldPerformance) / oldPerformance) * 100)
            : 0;

        // Tạo lịch sử nâng cấp
        const history = new ToolHistory({
            tool: oldComponent.parentTool._id,
            subTool: newComponent._id,
            employee: oldComponent.parentTool.assignedTo || req.body.employeeId,
            action: 'Nâng cấp linh kiện',
            upgradeInfo: {
                oldComponent: oldComponentId,
                newComponent: newComponent._id,
                componentType: oldComponent.componentType,
                reason: upgradeReason || 'Nâng cấp hiệu năng',
                oldSpecs: oldSpecs,
                newSpecs: newSpecs,
                costDifference: costDifference,
                performanceGain: performanceGain
            },
            conditionBefore: oldCondition,
            conditionAfter: newComponent.condition,
            notes: `Nâng cấp ${oldComponent.componentType}: ${oldComponent.name} → ${newComponent.name}`,
            performedBy: req.user.id
        });

        await history.save();

        const populatedNew = await SubTool.findById(newComponent._id)
            .populate('parentTool', 'code name')
            .populate('upgradedFrom', 'code name brand model')
            .populate('assignedTo', 'name position');

        res.status(201).json({
            success: true,
            message: `Nâng cấp ${oldComponent.componentType} thành công`,
            data: {
                oldComponent,
                newComponent: populatedNew,
                history,
                improvement: {
                    costDifference: `${costDifference >= 0 ? '+' : ''}${costDifference.toLocaleString('vi-VN')} VNĐ`,
                    performanceGain: `${performanceGain >= 0 ? '+' : ''}${performanceGain}%`
                }
            }
        });
    } catch (error) {
        console.error('Upgrade component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Thêm linh kiện mới (có lưu lịch sử)
exports.create = async (req, res) => {
    try {
        const { parentTool, name, componentType, ...otherData } = req.body;

        const parent = await Tool.findById(parentTool);
        if (!parent) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy tool cha'
            });
        }

        const subTool = new SubTool({
            name,
            componentType,
            parentTool,
            category: parent.category,
            branch: parent.branch,
            status: parent.status,
            assignedTo: parent.assignedTo,
            assignedDate: parent.assignedDate,
            ...otherData
        });

        await subTool.save();

        // Cập nhật tool cha
        parent.hasSubTools = true;
        await parent.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: parentTool,
            subTool: subTool._id,
            employee: parent.assignedTo || req.body.employeeId,
            action: 'Thêm linh kiện',
            condition: subTool.condition,
            notes: `Thêm linh kiện mới: ${componentType} - ${name}`,
            performedBy: req.user.id
        });
        await history.save();

        const populatedSubTool = await SubTool.findById(subTool._id)
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code');

        res.status(201).json({
            success: true,
            message: 'Thêm linh kiện thành công',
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

// Gỡ linh kiện (có lưu lịch sử)
exports.removeComponent = async (req, res) => {
    try {
        const { subToolId, reason } = req.body;

        const subTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name assignedTo');

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện'
            });
        }

        // Cập nhật trạng thái
        const oldStatus = subTool.status;
        subTool.status = 'Khả dụng';
        subTool.assignedTo = null;
        subTool.assignedDate = null;
        await subTool.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: subTool.parentTool._id,
            upgradeInfo: {
                newComponent: subTool._id,  // ← Dùng upgradeInfo
                componentType: subToolType
            },
            employee: subTool.parentTool.assignedTo || req.body.employeeId,
            action: 'Gỡ linh kiện',
            condition: subTool.condition,
            notes: `Gỡ ${subTool.componentType} - ${subTool.name}. Lý do: ${reason || 'Không rõ'}`,
            performedBy: req.user.id
        });
        await history.save();

        res.json({
            success: true,
            message: 'Gỡ linh kiện thành công',
            data: subTool
        });
    } catch (error) {
        console.error('Remove component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Sửa chữa/Bảo dưỡng linh kiện (có lưu lịch sử)
exports.maintenanceComponent = async (req, res) => {
    try {
        const { subToolId, action, notes, conditionAfter } = req.body;

        const subTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name assignedTo');

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện'
            });
        }

        const conditionBefore = subTool.condition;

        // Cập nhật thông tin bảo dưỡng
        subTool.lastMaintenanceDate = new Date();
        if (conditionAfter) subTool.condition = conditionAfter;
        if (action === 'Bảo dưỡng') {
            subTool.maintenanceRequired = false;
            // Đặt lịch bảo dưỡng tiếp theo (3 tháng sau)
            const nextDate = new Date();
            nextDate.setMonth(nextDate.getMonth() + 3);
            subTool.nextMaintenanceDate = nextDate;
        }
        await subTool.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: subTool.parentTool._id,
            subTool: subToolId,
            employee: subTool.parentTool.assignedTo || req.body.employeeId,
            action: action === 'Sửa chữa' ? 'Sửa chữa linh kiện' : 'Bảo dưỡng',
            conditionBefore,
            conditionAfter: subTool.condition,
            notes: notes || `${action} ${subTool.componentType} - ${subTool.name}`,
            performedBy: req.user.id
        });
        await history.save();

        res.json({
            success: true,
            message: `${action} linh kiện thành công`,
            data: subTool
        });
    } catch (error) {
        console.error('Maintenance component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

module.exports = exports;













// const SubTool = require('../models/subTool.model');
// const Tool = require('../models/tool.model');

// exports.getAllSubTool = async (req, res) => {
//     try {
//         const filter = {};
//         if (req.query.parentTool) filter.parentTool = req.query.parentTool;
//         if (req.query.parentSubTool) filter.parentSubTool = req.query.parentSubTool;

//         const subTools = await SubTool.find(filter)
//             .populate('parentTool', 'name code')
//             .populate('parentSubTool', 'name')
//             .populate('category', 'name')

//         res.status(200).json({
//             success: true,
//             data: subTools
//         });
//     } catch (error) {
//         res.status(500).json({ message: 'Lỗi khi lấy danh sách SubTool', error: error.message });
//     }
// }

// exports.getByParentTool = async (req, res) => {
//     try {
//         const { parentToolId } = req.params;
//         const subTools = await SubTool.find({ parentTool: parentToolId }).populate('category');
//         res.status(200).json({ success: true, data: subTools });
//     } catch (error) {
//         res.status(500).json({ message: 'Lỗi khi lấy SubTool', error: error.message });
//     }
// };

// exports.getSubToolById = async (req, res) => {
//     try {
//         const subTool = await SubTool.findById(req.params.id)
//             .populate('parentTool', 'name code')
//             .populate('parentSubTool', 'name')
//             .populate('children')
//             .lean()

//         if (!subTool) return res.status(404).json({ message: 'Không tìm thấy subTool' });
//         res.status(200).json({
//             success: true,
//             data: subTool
//         });

//     } catch (error) {
//         res.status(500).json({ message: 'Lỗi khi lấy SubTool', error: error.message });
//     }
// }

// exports.createSubTool = async (req, res) => {
//     try {
//         const { parentTool, parentSubTool, name, category, brand, model, serialNumber, status, condition, notes, specifications } = req.body;

//         const tool = await Tool.findById(parentTool);

//         if (!tool) return res.status(404).json({ message: 'Tool cha không tồn tại' });

//         const newSubTool = await SubTool.create({
//             parentTool,
//             parentSubTool,
//             name,
//             category,
//             brand,
//             model,
//             serialNumber,
//             status,
//             condition,
//             notes,
//             specifications
//         });

//         res.status(201).json({
//             success: true,
//             data: newSubTool
//         });
//     } catch (error) {
//         res.status(500).json({ message: 'Lỗi khi tạo SubTool', error: error.message });
//     }
// }

// exports.updateSubTool = async (req, res) => {
//     try {
//         const updated = await SubTool.findByIdAndUpdate(req.params.id, req.body, { new: true });
//         if (!updated) return res.status(404).json({ message: 'Không tìm thấy SubTool' });
//         res.status(200).json({
//             success: true,
//             data: updated
//         });
//     } catch (error) {
//         res.status(500).json({ message: 'Lỗi khi cập nhật SubTool', error: error.message });
//     }
// }

// exports.deleteSubTool = async (req, res) => {
//     try {
//         const subTool = await SubTool.findById(req.params.id);
//         if (!subTool) return res.status(404).json({ message: 'Không tìm thấy SubTool' });

//         // Kiểm tra xem có subtool con không
//         const childrenCount = await SubTool.countDocuments({ parentSubTool: subTool._id });
//         if (childrenCount > 0)
//             return res.status(400).json({ message: 'Không thể xóa, SubTool này có các thành phần con' });

//         await subTool.deleteOne();
//         res.status(200).json({ message: 'Xóa SubTool thành công' });
//     } catch (error) {
//         res.status(500).json({ message: 'Lỗi khi xóa SubTool', error: error.message });
//     }
// };