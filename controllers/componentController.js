const Component = require('../models/component.model');
const SubTool = require('../models/subTool.model');
const Tool = require('../models/tool.model');
const ToolHistory = require('../models/toolhistory.model');
const Employee = require('../models/employee.model');

// Lấy tất cả Components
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

// Lấy Component theo ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;

        const component = await Component.findById(id)
            .populate('subTool', 'code name subToolType')
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate('upgradedFrom', 'code name brand model specifications')
            .populate('upgradedTo', 'code name brand model specifications');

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

// Lấy Components theo SubTool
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

        const components = await Component.find({ subTool: subToolId , isDelete : false})
            .populate('category', 'name')
            .populate('parentTool', 'code name')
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
                name: subTool.name,
                subToolType: subTool.subToolType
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

exports.create = async (req, res) => {
    try {
        const { subTool, parentTool, componentType, name, condition, notes, code, brand, model, purchasePrice, quantity } = req.body;

        if (!subTool) {
            return res.status(400).json({ success: false, message: "subTool là bắt buộc" });
        }

        const subToolDoc = await SubTool.findById(subTool);
        if (!subToolDoc) {
            return res.status(404).json({ success: false, message: "Không tìm thấy SubTool" });
        }

        const missingFields = [];
        if (!subToolDoc.branch) missingFields.push("branch");
        if (!subToolDoc.subToolType) missingFields.push("subToolType");
        if (!subToolDoc.code) missingFields.push("code");
        if (!subToolDoc.brand) missingFields.push("brand");
        if (!subToolDoc.model) missingFields.push("model");
        if (!subToolDoc.purchasePrice) missingFields.push("purchasePrice");
        if (!subToolDoc.quantity) missingFields.push("quantity");

        if (missingFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: `SubTool thiếu dữ liệu required: ${missingFields.join(", ")}`
            });
        }

        if (!parentTool) {
            return res.status(400).json({ success: false, message: "parentTool là bắt buộc" });
        }
        const parentToolDoc = await Tool.findById(parentTool);
        if (!parentToolDoc) {
            return res.status(404).json({ success: false, message: "Không tìm thấy Tool cha" });
        }

        const component = new Component({
            name,
            componentType,
            subTool,
            brand,
            model,
            quantity,
            purchasePrice,
            parentTool,
            branch: subToolDoc.branch,
            category: subToolDoc.category,
            code,
            status: 'Đang sử dụng',
            condition: condition || 'Mới',
            notes: notes || '',
            assignedTo: parentToolDoc.assignedTo || null,
        });
        await component.save();

        subToolDoc.hasComponents = true;
        await subToolDoc.save();

        const history = new ToolHistory({
            tool: parentTool,
            subTool,
            brand,
            model,
            quantity,
            purchasePrice,
            component: component._id,
            employee: parentToolDoc.assignedTo || req.body.employeeId || req.user.id,
            action: 'Thêm linh kiện',
            condition: component.condition,
            notes: `Thêm linh kiện ${componentType}: ${name} vào ${subToolDoc.name}`,
            performedBy: req.user.id
        });
        await history.save();

        const populatedComponent = await Component.findById(component._id)
            .populate('subTool', 'code name subToolType')
            .populate('parentTool', 'code name')
            .populate('branch', 'name code')
            .populate('category', 'name')
            .populate('assignedTo', 'name email');

        res.status(201).json({
            success: true,
            message: 'Thêm linh kiện thành công',
            data: populatedComponent
        });
    } catch (error) {
        console.error('Create component error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server', error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        delete updateData.subTool;
        delete updateData.parentTool;

        const component = await Component.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        )
            .populate('subTool', 'code name subToolType')
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code');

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

// Xóa Component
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

exports.upgradeComponent = async (req, res) => {
    try {
        const { oldComponentId, newComponentData, upgradeReason } = req.body;

        const oldComponent = await Component.findById(oldComponentId)
            .populate('subTool', 'code name')
            // .populate('parentTool', 'code name assignedTo')
            .populate({
                path: 'parentTool',
                select: 'name code assignedTo',
                populate: {
                    path: 'assignedTo',
                    select: 'name',
                }
            });

        if (!oldComponent) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện cũ'
            });
        }

        const oldSpecs = {
            brand: oldComponent.brand,
            model: oldComponent.model,
            ...oldComponent.specifications?.toObject()
        };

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

        const newSpecs = {
            brand: newComponent.brand,
            model: newComponent.model,
            ...newComponent.specifications?.toObject()
        };

        const oldCondition = oldComponent.condition;
        oldComponent.status = 'Đã nâng cấp';
        oldComponent.upgradedTo = newComponent._id;
        oldComponent.upgradeDate = new Date();
        await oldComponent.save();

        const costDiff = (newComponent.purchasePrice || 0) - (oldComponent.purchasePrice || 0);
        const oldPerf = oldComponent.performance?.benchmarkScore || 0;
        const newPerf = newComponent.performance?.benchmarkScore || 0;
        const perfGain = oldPerf > 0 ? Math.round(((newPerf - oldPerf) / oldPerf) * 100) : 0;

        const history = new ToolHistory({
            tool: oldComponent.parentTool._id,
            subTool: oldComponent.subTool._id,
            component: newComponent._id,
            employee: oldComponent.parentTool.assignedTo || req.body.employeeId || req.user.id,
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

exports.getFullConfiguration = async (req, res) => {
    try {
        const { toolId } = req.params;

        const tool = await Tool.findOne({_id : toolId , isDelete : false})
            .populate({
                path: 'assignedTo',
                select: 'name position email',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            });
        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy máy tính'
            });
        }

        const subTools = await SubTool.find({ parentTool: toolId, isDelete : false })
            .sort({ subToolType: 1 });

        const fullConfig = await Promise.all(subTools.map(async (subTool) => {
            const components = await Component.find({
                subTool: subTool._id,
                status: 'Đang sử dụng',
                isDelete : false
            }).sort({ componentType: 1 });

            return {
                subTool: {
                    _id: subTool._id,
                    code: subTool.code,
                    name: subTool.name,
                    subToolType: subTool.subToolType,
                    brand: subTool.brand,
                    model: subTool.model,
                    purchasePrice: subTool.purchasePrice
                },
                components: components
            };
        }));

        const allComponents = await Component.find({ parentTool: toolId, isDelete : false});
        const totalComponentValue = allComponents.reduce((sum, c) => sum + (c.purchasePrice || 0), 0);
        const totalSubToolValue = subTools.reduce((sum, s) => sum + (s.purchasePrice || 0), 0);
        const totalValue = totalComponentValue + totalSubToolValue + (tool.purchasePrice || 0);

        const totalPower = allComponents.reduce((sum, c) =>
            sum + (c.performance?.powerConsumption || 0), 0
        );

        res.json({
            success: true,
            data: {
                tool: {
                    _id: tool._id,
                    code: tool.code,
                    name: tool.name,
                    assignedTo: tool.assignedTo,
                    purchasePrice: tool.purchasePrice
                },
                configuration: fullConfig,
                summary: {
                    totalSubTools: subTools.length,
                    totalComponents: allComponents.length,
                    totalValue: totalValue,
                    totalPower: `${totalPower}W`,
                    breakdown: {
                        tool: tool.purchasePrice || 0,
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


exports.getFullDeletedConfiguration = async (req, res) => {
    try {
        const { toolId } = req.params;

        const tool = await Tool.findById(toolId)
            .populate({
                path: 'assignedTo',
                select: 'name position email',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            });
        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy máy tính'
            });
        }

        const subTools = await SubTool.find({ parentTool: toolId })
            .sort({ subToolType: 1 });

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
                    model: subTool.model,
                    purchasePrice: subTool.purchasePrice
                },
                components: components
            };
        }));

        const allComponents = await Component.find({ parentTool: toolId });
        const totalComponentValue = allComponents.reduce((sum, c) => sum + (c.purchasePrice || 0), 0);
        const totalSubToolValue = subTools.reduce((sum, s) => sum + (s.purchasePrice || 0), 0);
        const totalValue = totalComponentValue + totalSubToolValue + (tool.purchasePrice || 0);

        const totalPower = allComponents.reduce((sum, c) =>
            sum + (c.performance?.powerConsumption || 0), 0
        );

        res.json({
            success: true,
            data: {
                tool: {
                    _id: tool._id,
                    code: tool.code,
                    name: tool.name,
                    assignedTo: tool.assignedTo,
                    purchasePrice: tool.purchasePrice
                },
                configuration: fullConfig,
                summary: {
                    totalSubTools: subTools.length,
                    totalComponents: allComponents.length,
                    totalValue: totalValue,
                    totalPower: `${totalPower}W`,
                    breakdown: {
                        tool: tool.purchasePrice || 0,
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

exports.compareComponents = async (req, res) => {
    try {
        const { componentId1, componentId2 } = req.query;

        const comp1 = await Component.findById(componentId1);
        const comp2 = await Component.findById(componentId2);

        if (!comp1 || !comp2) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện để so sánh'
            });
        }

        if (comp1.componentType !== comp2.componentType) {
            return res.status(400).json({
                success: false,
                message: 'Không thể so sánh 2 loại linh kiện khác nhau'
            });
        }

        const comparison = {
            componentType: comp1.componentType,
            component1: {
                code: comp1.code,
                name: comp1.name,
                brand: comp1.brand,
                model: comp1.model,
                specifications: comp1.specifications,
                performance: comp1.performance,
                purchasePrice: comp1.purchasePrice,
                condition: comp1.condition,
                usageMonths: comp1.usageMonths
            },
            component2: {
                code: comp2.code,
                name: comp2.name,
                brand: comp2.brand,
                model: comp2.model,
                specifications: comp2.specifications,
                performance: comp2.performance,
                purchasePrice: comp2.purchasePrice,
                condition: comp2.condition,
                usageMonths: comp2.usageMonths
            },
            differences: {
                priceDiff: (comp2.purchasePrice || 0) - (comp1.purchasePrice || 0),
                performanceDiff: (comp2.performance?.benchmarkScore || 0) - (comp1.performance?.benchmarkScore || 0),
                powerDiff: (comp2.performance?.powerConsumption || 0) - (comp1.performance?.powerConsumption || 0)
            },
            recommendation: null
        };

        if (comparison.differences.performanceDiff > 20) {
            comparison.recommendation = 'Nên nâng cấp - Hiệu năng tăng đáng kể';
        } else if (comp1.condition === 'Cũ' || comp1.condition === 'Hỏng') {
            comparison.recommendation = 'Nên nâng cấp - Linh kiện cũ đã xuống cấp';
        } else if (comp1.usageMonths > 36) {
            comparison.recommendation = 'Cân nhắc nâng cấp - Đã sử dụng quá 3 năm';
        } else {
            comparison.recommendation = 'Chưa cần nâng cấp - Linh kiện hiện tại vẫn tốt';
        }

        res.json({
            success: true,
            data: comparison
        });
    } catch (error) {
        console.error('Compare components error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.getUpgradeRecommendations = async (req, res) => {
    try {
        const recommendations = await Component.find({
            status: 'Đang sử dụng',
            $or: [
                { upgradePriority: 'Cao' },
                { upgradePriority: 'Khẩn cấp' },
                { condition: 'Hỏng' },
                { condition: 'Cũ' }
            ]
        })
            .populate('parentTool', 'code name')
            .populate('subTool', 'code name')
            .sort({ upgradePriority: -1, condition: 1 });

        res.json({
            success: true,
            data: recommendations,
            count: recommendations.length
        });
    } catch (error) {
        console.error('Get recommendations error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.assign = async (req, res) => {
    try {
        const { componentId, employeeId, targetSubToolId, condition, notes } = req.body;

        if (!componentId || !employeeId) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin: componentId và employeeId là bắt buộc'
            });
        }

        const component = await Component.findById(componentId)
            .populate('subTool', 'code name subToolType parentTool')
            .populate('parentTool', 'code name assignedTo');

        if (!component) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Component'
            });
        }

        const newEmployee = await Employee.findById(employeeId);
        if (!newEmployee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên'
            });
        }

        const oldSubTool = component.subTool;
        const oldParentTool = component.parentTool;
        const oldCondition = component.condition;

        if (targetSubToolId && targetSubToolId !== component.subTool._id.toString()) {
            const targetSubTool = await SubTool.findById(targetSubToolId)
                .populate('parentTool', 'code name assignedTo');

            if (!targetSubTool) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy SubTool đích'
                });
            }

            if (!targetSubTool.assignedTo || targetSubTool.assignedTo.toString() !== employeeId) {
                return res.status(400).json({
                    success: false,
                    message: `SubTool đích (${targetSubTool.name}) chưa được giao cho nhân viên ${newEmployee.name}`
                });
            }

            const targetParentTool = await Tool.findById(targetSubTool.parentTool._id)
                .populate('assignedTo', 'name');

            if (!targetParentTool.assignedTo || targetParentTool.assignedTo._id.toString() !== employeeId) {
                return res.status(400).json({
                    success: false,
                    message: `Tool cha (${targetParentTool.name}) của SubTool đích chưa được giao cho nhân viên ${newEmployee.name}`
                });
            }

            if (component.category?.toString() !== targetSubTool.category?.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'Component và SubTool đích phải cùng danh mục'
                });
            }

            if (component.branch?.toString() !== targetSubTool.branch?.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'Component và SubTool đích phải cùng chi nhánh'
                });
            }

            if (targetSubTool.subToolType !== 'Thùng CPU' &&
                ['CPU', 'RAM', 'SSD', 'HDD', 'VGA', 'Mainboard', 'PSU'].includes(component.componentType)) {
                return res.status(400).json({
                    success: false,
                    message: `Component loại ${component.componentType} chỉ có thể gắn vào Thùng CPU, không thể gắn vào ${targetSubTool.subToolType}`
                });
            }
            const multiSlotTypes = ['RAM', 'SSD', 'HDD', 'VGA']; // Các loại có thể có nhiều
            if (!multiSlotTypes.includes(component.componentType)) {
                const existingComponent = await Component.findOne({
                    subTool: targetSubToolId,
                    componentType: component.componentType,
                    _id: { $ne: componentId }
                });

                if (existingComponent) {
                    return res.status(400).json({
                        success: false,
                        message: `SubTool đích đã có ${component.componentType} rồi (${existingComponent.name})`,
                        existingComponent: {
                            code: existingComponent.code,
                            name: existingComponent.name
                        }
                    });
                }
            }
            const remainingInOldSubTool = await Component.countDocuments({
                subTool: component.subTool._id,
                _id: { $ne: componentId }
            });

            if (remainingInOldSubTool === 0) {
                await SubTool.findByIdAndUpdate(component.subTool._id, { hasComponents: false });
            }


            await SubTool.findByIdAndUpdate(targetSubToolId, { hasComponents: true });

            component.subTool = targetSubToolId;
            component.parentTool = targetSubTool.parentTool._id;
            component.category = targetSubTool.category;
            component.branch = targetSubTool.branch;

            const count = await Component.countDocuments({
                subTool: targetSubToolId,
                componentType: component.componentType
            });

            const typeCode = component.componentType.replace(/\s+/g, '').substring(0, 3).toUpperCase();
            // component.code = `${targetSubTool.code}-${typeCode}${String(count + 1).padStart(3, '0')}`;

        } else if (!targetSubToolId) {
            const currentSubTool = await SubTool.findById(component.subTool._id)
                .populate('assignedTo', 'name');

            if (!currentSubTool.assignedTo || currentSubTool.assignedTo._id.toString() !== employeeId) {
                return res.status(400).json({
                    success: false,
                    message: `SubTool hiện tại (${currentSubTool.name}) chưa được giao cho nhân viên ${newEmployee.name}. Vui lòng chỉ định SubTool đích hoặc giao SubTool trước.`
                });
            }
        }

        component.status = 'Đang sử dụng';
        if (condition) component.condition = condition;

        await component.save();

        let historyNote = '';
        if (targetSubToolId && targetSubToolId !== oldSubTool._id.toString()) {
            historyNote = `Chuyển ${component.componentType} từ ${oldSubTool.name} sang SubTool mới và giao cho ${newEmployee.name}`;
        } else {
            historyNote = `Giao ${component.componentType} cho ${newEmployee.name}`;
        }

        if (notes) {
            historyNote += `. ${notes}`;
        }

        if (targetSubToolId && targetSubToolId !== oldSubTool._id.toString()) {
            const oldHistory = new ToolHistory({
                tool: oldParentTool._id,
                subTool: oldSubTool._id,
                component: componentId,
                employee: employeeId,
                action: 'Chuyển linh kiện',
                conditionBefore: oldCondition,
                conditionAfter: component.condition,
                notes: `Chuyển ${component.componentType} ra khỏi ${oldSubTool.name}`,
                performedBy: req.user.id
            });
            await oldHistory.save();
        }

        const newHistory = new ToolHistory({
            tool: component.parentTool,
            subTool: component.subTool,
            component: componentId,
            employee: employeeId,
            action: targetSubToolId && targetSubToolId !== oldSubTool._id.toString()
                ? 'Chuyển linh kiện vào'
                : 'Giao linh kiện',
            conditionBefore: oldCondition,
            conditionAfter: component.condition,
            notes: historyNote,
            performedBy: req.user.id
        });
        await newHistory.save();

        const updatedComponent = await Component.findById(componentId)
            .populate('subTool', 'code name subToolType')
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code');

        res.json({
            success: true,
            message: targetSubToolId && targetSubToolId !== oldSubTool._id.toString()
                ? `Chuyển Component sang SubTool mới và giao cho ${newEmployee.name} thành công`
                : `Giao Component cho ${newEmployee.name} thành công`,
            data: updatedComponent,
            changes: {
                oldSubTool: oldSubTool.name,
                newSubTool: updatedComponent.subTool.name,
                transferred: targetSubToolId && targetSubToolId !== oldSubTool._id.toString()
            }
        });
    } catch (error) {
        console.error('Assign component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.revoke = async (req, res) => {
    try {
        const { componentId, condition, notes } = req.body;

        if (!componentId) {
            return res.status(400).json({
                success: false,
                message: 'componentId là bắt buộc'
            });
        }

        const component = await Component.findById(componentId)
            .populate('subTool', 'code name')
            .populate('parentTool', 'code name assignedTo');

        if (!component) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Component'
            });
        }

        if (component.status === 'Dự phòng') {
            return res.status(400).json({
                success: false,
                message: 'Component đã ở trạng thái Dự phòng'
            });
        }

        const oldCondition = component.condition;
        const employeeId = component.parentTool.assignedTo;

        component.status = 'Dự phòng';
        if (condition) component.condition = condition;
        await component.save();

        const history = new ToolHistory({
            tool: component.parentTool._id,
            subTool: component.subTool._id,
            component: componentId,
            employee: employeeId,
            action: 'Thu hồi Component',
            conditionBefore: oldCondition,
            conditionAfter: component.condition,
            notes: notes || `Thu hồi ${component.componentType}: ${component.name} từ ${component.subTool.name}`,
            performedBy: req.user.id
        });
        await history.save();

        const updatedComponent = await Component.findById(componentId)
            .populate('subTool', 'code name')
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code');

        res.json({
            success: true,
            message: 'Thu hồi Component thành công',
            data: updatedComponent
        });
    } catch (error) {
        console.error('Revoke component error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.softDelete = async (req, res) => {
    try {
        const { id } = req.params;

        const components = await Component.findById(id);

        if (!components) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy linh kiện'
            });
        }

        if (req.user.role === 'manager' && components.branch.toString() !== req.user.branchId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền xoá linh kiện'
            });
        }
        components.isDelete = true,
        components.deletedAt = new Date();
        components.deletedBy = req.user.id;

        await components.save();

        res.json({
            success: true,
            message: 'Xoá công cụ thành công',
            data: components,
        })
    } catch (error) {
        console.error('Soft delete tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};



module.exports = exports;