const Component = require('../models/component.model');
const SubTool = require('../models/subTool.model');
const Tool = require('../models/tool.model');
const ToolHistory = require('../models/toolhistory.model');

// Lấy tất cả components
exports.getAll = async (req, res) => {
    try {
        const { subTool, parentTool, componentType, status } = req.query;
        
        const filter = {};
        if (subTool) filter.subTool = subTool;
        if (parentTool) filter.parentTool = parentTool;
        if (componentType) filter.componentType = componentType;
        if (status) filter.status = status;

        const components = await Component.find(filter)
            .populate('subTool', 'code name subToolType')
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .sort({ componentType: 1, createdAt: -1 });

        res.json({
            success: true,
            data: components,
            count: components.length
        });
    } catch (error) {
        console.error('Get all components error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy component theo ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;

        const component = await Component.findById(id)
            .populate('subTool', 'code name subToolType')
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate('upgradedFrom', 'code name brand model')
            .populate('upgradedTo', 'code name brand model');

        if (!component) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện'
            });
        }

        res.json({
            success: true,
            data: component
        });
    } catch (error) {
        console.error('Get component by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy components theo SubTool (Thùng CPU)
exports.getBySubTool = async (req, res) => {
    try {
        const { subToolId } = req.params;

        const subTool = await SubTool.findById(subToolId);
        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        const components = await Component.find({ subTool: subToolId })
            .populate('category', 'name')
            .sort({ componentType: 1 });

        // Nhóm theo loại
        const grouped = {};
        components.forEach(comp => {
            if (!grouped[comp.componentType]) {
                grouped[comp.componentType] = [];
            }
            grouped[comp.componentType].push(comp);
        });

        res.json({
            success: true,
            data: components,
            grouped,
            count: components.length,
            subTool: {
                _id: subTool._id,
                code: subTool.code,
                name: subTool.name
            }
        });
    } catch (error) {
        console.error('Get components by SubTool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Tạo component mới
exports.create = async (req, res) => {
    try {
        const { subTool, parentTool, componentType, name, ...otherData } = req.body;

        const subToolDoc = await SubTool.findById(subTool);
        if (!subToolDoc) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        const parentToolDoc = await Tool.findById(parentTool);
        if (!parentToolDoc) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Tool cha'
            });
        }

        const component = new Component({
            name,
            componentType,
            subTool,
            parentTool,
            category: subToolDoc.category,
            branch: subToolDoc.branch,
            status: 'Đang sử dụng',
            ...otherData
        });

        await component.save();

        // Cập nhật SubTool
        subToolDoc.hasComponents = true;
        await subToolDoc.save();

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: parentTool,
            subTool: subTool,
            employee: parentToolDoc.assignedTo || req.body.employeeId,
            action: 'Thêm linh kiện',
            condition: component.condition,
            notes: `Thêm linh kiện ${componentType}: ${name} vào ${subToolDoc.name}`,
            performedBy: req.user.id
        });
        await history.save();

        const populatedComponent = await Component.findById(component._id)
            .populate('subTool', 'code name')
            .populate('parentTool', 'code name');

        res.status(201).json({
            success: true,
            message: 'Thêm linh kiện thành công',
            data: populatedComponent
        });
    } catch (error) {
        console.error('Create component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Cập nhật component
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Không cho phép thay đổi subTool và parentTool
        delete updateData.subTool;
        delete updateData.parentTool;

        const component = await Component.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        )
            .populate('subTool', 'code name')
            .populate('parentTool', 'code name');

        if (!component) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện'
            });
        }

        res.json({
            success: true,
            message: 'Cập nhật linh kiện thành công',
            data: component
        });
    } catch (error) {
        console.error('Update component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa component
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;

        const component = await Component.findById(id);
        if (!component) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện'
            });
        }

        const subToolId = component.subTool;
        await Component.findByIdAndDelete(id);

        // Kiểm tra còn component nào khác không
        const remainingComponents = await Component.countDocuments({ subTool: subToolId });
        if (remainingComponents === 0) {
            await SubTool.findByIdAndUpdate(subToolId, { hasComponents: false });
        }

        res.json({
            success: true,
            message: 'Xóa linh kiện thành công'
        });
    } catch (error) {
        console.error('Delete component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Nâng cấp component
exports.upgradeComponent = async (req, res) => {
    try {
        const { oldComponentId, newComponentData, upgradeReason } = req.body;

        const oldComponent = await Component.findById(oldComponentId)
            .populate('subTool', 'code name')
            .populate('parentTool', 'code name assignedTo');

        if (!oldComponent) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện cũ'
            });
        }

        // Lưu specs cũ
        const oldSpecs = {
            brand: oldComponent.brand,
            model: oldComponent.model,
            ...oldComponent.specifications?.toObject()
        };

        // Tạo component mới
        const newComponent = new Component({
            ...newComponentData,
            subTool: oldComponent.subTool._id,
            parentTool: oldComponent.parentTool._id,
            category: oldComponent.category,
            branch: oldComponent.branch,
            componentType: oldComponent.componentType,
            slot: oldComponent.slot,
            position: oldComponent.position,
            upgradedFrom: oldComponentId,
            upgradeDate: new Date(),
            status: 'Đang sử dụng'
        });

        await newComponent.save();

        // Lưu specs mới
        const newSpecs = {
            brand: newComponent.brand,
            model: newComponent.model,
            ...newComponent.specifications?.toObject()
        };

        // Cập nhật component cũ
        const oldCondition = oldComponent.condition;
        oldComponent.status = 'Đã nâng cấp';
        oldComponent.upgradedTo = newComponent._id;
        oldComponent.upgradeDate = new Date();
        await oldComponent.save();

        // Tính toán chênh lệch
        const costDiff = (newComponent.purchasePrice || 0) - (oldComponent.purchasePrice || 0);
        const oldPerf = oldComponent.performance?.benchmarkScore || 0;
        const newPerf = newComponent.performance?.benchmarkScore || 0;
        const perfGain = oldPerf > 0 ? Math.round(((newPerf - oldPerf) / oldPerf) * 100) : 0;

        // Tạo lịch sử
        const history = new ToolHistory({
            tool: oldComponent.parentTool._id,
            subTool: oldComponent.subTool._id,
            employee: oldComponent.parentTool.assignedTo || req.body.employeeId,
            action: 'Nâng cấp linh kiện',
            upgradeInfo: {
                oldComponent: oldComponentId,
                newComponent: newComponent._id,
                componentType: oldComponent.componentType,
                reason: upgradeReason || 'Nâng cấp hiệu năng',
                oldSpecs,
                newSpecs,
                costDifference: costDiff,
                performanceGain: perfGain
            },
            conditionBefore: oldCondition,
            conditionAfter: newComponent.condition,
            notes: `Nâng cấp ${oldComponent.componentType}: ${oldComponent.name} → ${newComponent.name}`,
            performedBy: req.user.id
        });
        await history.save();

        const populatedNew = await Component.findById(newComponent._id)
            .populate('subTool', 'code name')
            .populate('parentTool', 'code name')
            .populate('upgradedFrom', 'code name brand model');

        res.status(201).json({
            success: true,
            message: `Nâng cấp ${oldComponent.componentType} thành công`,
            data: {
                oldComponent,
                newComponent: populatedNew,
                improvement: {
                    costDifference: `${costDiff >= 0 ? '+' : ''}${costDiff.toLocaleString('vi-VN')} VNĐ`,
                    performanceGain: `${perfGain >= 0 ? '+' : ''}${perfGain}%`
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

// Lấy cấu hình đầy đủ của máy tính (3 cấp)
exports.getFullConfiguration = async (req, res) => {
    try {
        const { toolId } = req.params;

        const tool = await Tool.findById(toolId);
        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy máy tính'
            });
        }

        // Lấy tất cả SubTools
        const subTools = await SubTool.find({ parentTool: toolId })
            .sort({ subToolType: 1 });

        // Lấy tất cả Components cho từng SubTool
        const fullConfig = await Promise.all(subTools.map(async (subTool) => {
            const components = await Component.find({ 
                subTool: subTool._id,
                status: 'Đang sử dụng'
            }).sort({ componentType: 1 });

            return {
                subTool: {
                    _id: subTool._id,
                    code: subTool.code,
                    name: subTool.name,
                    subToolType: subTool.subToolType,
                    brand: subTool.brand,
                    model: subTool.model
                },
                components: components
            };
        }));

        // Tính tổng giá trị
        const allComponents = await Component.find({ parentTool: toolId });
        const totalComponentValue = allComponents.reduce((sum, c) => sum + (c.purchasePrice || 0), 0);
        const totalSubToolValue = subTools.reduce((sum, s) => sum + (s.purchasePrice || 0), 0);
        const totalValue = totalComponentValue + totalSubToolValue + (tool.purchasePrice || 0);

        res.json({
            success: true,
            data: {
                tool: {
                    _id: tool._id,
                    code: tool.code,
                    name: tool.name,
                    assignedTo: tool.assignedTo
                },
                configuration: fullConfig,
                summary: {
                    totalSubTools: subTools.length,
                    totalComponents: allComponents.length,
                    totalValue: totalValue,
                    breakdown: {
                        tool: tool.purchasePrice || 0,
                        subTools: totalSub,
                        subTools: totalSubToolValue,
                        components: totalComponentValue
                    }
                }
            }
        });
    } catch (error) {
        console.error('Get full configuration error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};