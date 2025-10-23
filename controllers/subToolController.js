const SubTool = require('../models/subTool.model');
const Tool = require('../models/tool.model');
const ToolHistory = require('../models/toolhistory.model');
const Employee = require('../models/employee.model');
const Component = require('../models/component.model');


function removeVietnameseTones(str) {
    str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
    str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
    str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
    str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
    str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
    str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
    str = str.replace(/đ/g, "d");
    str = str.replace(/À|Á|Ạ|Ả|Ã|Â|Ầ|Ấ|Ậ|Ẩ|Ẫ|Ă|Ằ|Ắ|Ặ|Ẳ|Ẵ/g, "A");
    str = str.replace(/È|É|Ẹ|Ẻ|Ẽ|Ê|Ề|Ế|Ệ|Ể|Ễ/g, "E");
    str = str.replace(/Ì|Í|Ị|Ỉ|Ĩ/g, "I");
    str = str.replace(/Ò|Ó|Ọ|Ỏ|Õ|Ô|Ồ|Ố|Ộ|Ổ|Ỗ|Ơ|Ờ|Ớ|Ợ|Ở|Ỡ/g, "O");
    str = str.replace(/Ù|Ú|Ụ|Ủ|Ũ|Ư|Ừ|Ứ|Ự|Ử|Ữ/g, "U");
    str = str.replace(/Ỳ|Ý|Ỵ|Ỷ|Ỹ/g, "Y");
    str = str.replace(/Đ/g, "D");
    str = str.replace(/[^a-zA-Z0-9\s]/g, "");
    return str;
}

async function generateSubToolCode(subToolType) {
    const normalizedName = removeVietnameseTones(subToolType);
    const prefix = normalizedName.replace(/\s+/g, '').substring(0, 3).toUpperCase();

    const lastSubTool = await SubTool.find({
        code: new RegExp(`^${prefix}`),
        isDelete: false
    })
        .sort({ code: -1 })
        .limit(1);

    if (lastSubTool.length === 0) {
        return `${prefix}001`;
    } else {
        const lastCode = lastSubTool[0].code;
        const match = lastCode.match(/\d+$/);
        let number = 1;

        if (match) {
            number = parseInt(match[0], 10) + 1;
        }

        const numberStr = number.toString().padStart(3, '0');
        return `${prefix}${numberStr}`;
    }
}

exports.getAll = async (req, res) => {
    try {
        const { parentTool, subToolType, status, branch, assignedTo } = req.query;

        const filter = {};
        if (parentTool) filter.parentTool = parentTool;
        if (subToolType) filter.subToolType = subToolType;
        if (status) filter.status = status;
        if (branch) filter.branch = branch;
        if (assignedTo) filter.assignedTo = assignedTo;

        const subTools = await SubTool.find(filter)
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate({
                path: 'assignedTo',
                select: 'name position email',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate({
                path: 'components',
                select: 'code name componentType status condition'
            })
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: subTools,
            count: subTools.length
        });
    } catch (error) {
        console.error('Get all sub-tools error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy SubTool theo ID
exports.getById = async (req, res) => {
    try {
        const { id } = req.params;

        const subTool = await SubTool.findById(id)
            .populate('parentTool', 'code name brand model')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate({
                path: 'assignedTo',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate({
                path: 'components',
                select: 'code name componentType brand model status condition slot'
            });

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        res.json({
            success: true,
            data: subTool
        });
    } catch (error) {
        console.error('Get sub-tool by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Lấy SubTools theo Tool cha
exports.getByParentTool = async (req, res) => {
    try {
        const { parentId } = req.params;

        const parentTool = await Tool.findById(parentId);
        if (!parentTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Tool cha'
            });
        }

        const subTools = await SubTool.find({ parentTool: parentId, isDelete : false })
            .populate('category', 'name')
            .populate({
                path: 'assignedTo',
                select: 'name position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate({
                path: 'components',
                select: 'code name componentType status'
            })
            .sort({ subToolType: 1, createdAt: -1 });

        const subToolsWithComponentInfo = subTools.map(subTool => {
            const subToolObj = subTool.toObject();

            const componentCount = subToolObj.components ? subToolObj.components.length : 0;

            return {
                ...subToolObj,
                hasComponents: subToolObj.subToolType === 'Thùng CPU',
                count: componentCount
            };
        });

        res.json({
            success: true,
            data: subToolsWithComponentInfo,
            count: subToolsWithComponentInfo.length,
            parentTool: {
                _id: parentTool._id,
                code: parentTool.code,
                name: parentTool.name
            }
        });
    } catch (error) {
        console.error('Get sub-tools by parent error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.create = async (req, res) => {
    try {
        const {
            name,
            subToolType,
            parentTool,
            brand,
            model,
            serialNumber,
            specifications,
            purchaseDate,
            purchasePrice,
            warrantyUntil,
            status,
            condition,
            notes,
            quantity
        } = req.body;


        if (!name || !subToolType || !parentTool) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu thông tin bắt buộc: name, subToolType, parentTool'
            });
        }

        const parentToolDoc = await Tool.findById(parentTool)
            .populate('category', 'name')
            .populate('branch', 'name code');

        if (!parentToolDoc) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy Tool cha'
            });
        }

        if (!parentToolDoc.category) {
            return res.status(400).json({
                success: false,
                message: 'Tool cha chưa có danh mục (category)'
            });
        }

        if (!parentToolDoc.branch) {
            return res.status(400).json({
                success: false,
                message: 'Tool cha chưa có chi nhánh (branch)'
            });
        }

        const generatedCode = await generateSubToolCode(subToolType);

        const subTool = new SubTool({
            code: generatedCode,
            name,
            subToolType,
            parentTool,
            category: parentToolDoc.category._id,
            branch: parentToolDoc.branch._id,
            brand: brand || '',
            model: model || '',
            serialNumber: serialNumber || '',
            specifications: specifications || {},
            purchaseDate: purchaseDate || null,
            purchasePrice: purchasePrice || 0,
            warrantyUntil: warrantyUntil || null,
            status: status || 'Đang sử dụng',
            condition: condition || 'Tốt',
            notes: notes || '',
            quantity: quantity || '',
            assignedTo: parentToolDoc.assignedTo || null,
            assignedDate: parentToolDoc.assignedTo ? new Date() : null
        });

        await subTool.save();

        const history = new ToolHistory({
            tool: parentTool,
            subTool: subTool._id,
            employee: parentToolDoc.assignedTo || req.user.id,
            action: 'Thêm SubTool',
            condition: subTool.condition,
            notes: `Thêm ${subToolType}: ${name} vào ${parentToolDoc.name}`,
            quantity: subTool.quantity,
            performedBy: req.user.id
        });
        await history.save();

        const populatedSubTool = await SubTool.findById(subTool._id)
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate('assignedTo', 'name email');

        res.status(201).json({
            success: true,
            message: 'Thêm SubTool thành công',
            data: populatedSubTool
        });
    } catch (error) {
        console.error('Create SubTool error:', error);

        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern)[0];
            return res.status(400).json({
                success: false,
                message: `${field === 'code' ? 'Mã' : 'Serial Number'} đã tồn tại`
            });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                success: false,
                message: 'Dữ liệu không hợp lệ',
                errors: messages
            });
        }

        res.status(500).json({
            success: false,
            message: 'Lỗi server khi tạo SubTool',
            error: error.message
        });
    }
};


// exports.create = async (req, res) => {
//     try {
//         const { parentTool, name, subToolType, ...otherData } = req.body;

//         const parent = await Tool.findById(parentTool);
//         if (!parent) {
//             return res.status(404).json({
//                 success: false,
//                 message: 'Không tìm thấy Tool cha'
//             });
//         }

//         const subTool = new SubTool({
//             name,
//             subToolType,
//             parentTool,
//             category: parent.category,
//             branch: parent.branch,
//             status: parent.status,
//             assignedTo: parent.assignedTo,
//             assignedDate: parent.assignedDate,
//             ...otherData
//         });

//         await subTool.save();

//         // Cập nhật Tool cha
//         parent.hasSubTools = true;
//         await parent.save();

//         // Tạo lịch sử
//         const history = new ToolHistory({
//             tool: parentTool,
//             subTool: subTool._id,
//             employee: parent.assignedTo || req.body.employeeId || req.user.id,
//             action: 'Thêm SubTool',
//             condition: subTool.condition,
//             notes: `Thêm ${subToolType}: ${name}`,
//             performedBy: req.user.id
//         });
//         await history.save();

//         const populatedSubTool = await SubTool.findById(subTool._id)
//             .populate('parentTool', 'code name')
//             .populate('category', 'name')
//             .populate('branch', 'name code');

//         res.status(201).json({
//             success: true,
//             message: 'Tạo SubTool thành công',
//             data: populatedSubTool
//         });
//     } catch (error) {
//         console.error('Create sub-tool error:', error);
//         res.status(500).json({
//             success: false,
//             message: 'Lỗi server',
//             error: error.message
//         });
//     }
// };

// Cập nhật SubTool
exports.update = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = req.body;

        // Không cho phép thay đổi parentTool
        delete updateData.parentTool;

        const subTool = await SubTool.findByIdAndUpdate(
            id,
            updateData,
            { new: true, runValidators: true }
        )
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name code')
            .populate({
                path: 'assignedTo',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            });

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        res.json({
            success: true,
            message: 'Cập nhật SubTool thành công',
            data: subTool
        });
    } catch (error) {
        console.error('Update sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

// Xóa SubTool
exports.delete = async (req, res) => {
    try {
        const { id } = req.params;

        const subTool = await SubTool.findById(id);
        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        const componentCount = await Component.countDocuments({ subTool: id });

        if (componentCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Không thể xóa. SubTool này có ${componentCount} linh kiện bên trong. Vui lòng xóa các linh kiện trước.`
            });
        }

        const parentId = subTool.parentTool;
        await SubTool.findByIdAndDelete(id);

        // Kiểm tra còn SubTool nào khác không
        const remainingSubTools = await SubTool.countDocuments({ parentTool: parentId });
        if (remainingSubTools === 0) {
            await Tool.findByIdAndUpdate(parentId, { hasSubTools: false });
        }

        res.json({
            success: true,
            message: 'Xóa SubTool thành công'
        });
    } catch (error) {
        console.error('Delete sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.assign = async (req, res) => {
    try {
        const { subToolId, employeeId, condition, notes, targetToolId } = req.body;

        const subTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name assignedTo')
            .populate('assignedTo', 'name');

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        const newEmployee = await Employee.findById(employeeId);
        if (!newEmployee) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy nhân viên mới'
            });
        }


        const oldParentTool = subTool.parentTool;
        const oldEmployee = subTool.assignedTo;
        const oldCondition = subTool.condition;

        if (targetToolId && targetToolId !== subTool.parentTool._id.toString()) {
            const targetTool = await Tool.findById(targetToolId).populate('assignedTo', 'name');

            if (!targetTool) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy Tool đích'
                });
            }

            if (!targetTool.assignedTo || targetTool.assignedTo._id.toString() !== employeeId) {
                return res.status(400).json({
                    success: false,
                    message: `Tool đích (${targetTool.name}) chưa được giao cho nhân viên ${newEmployee.name}. Vui lòng giao Tool trước.`
                });
            }

            if (subTool.category.toString() !== targetTool.category.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'SubTool và Tool đích phải cùng danh mục'
                });
            }

            if (subTool.branch.toString() !== targetTool.branch.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'SubTool và Tool đích phải cùng chi nhánh'
                });
            }

            const existingSubTool = await SubTool.findOne({
                parentTool: targetToolId,
                subToolType: subTool.subToolType,
                _id: { $ne: subToolId }
            });

            if (existingSubTool) {
                return res.status(400).json({
                    success: false,
                    message: `Tool đích đã có ${subTool.subToolType} rồi. Không thể thêm SubTool cùng loại.`,
                    existingSubTool: {
                        code: existingSubTool.code,
                        name: existingSubTool.name
                    }
                });
            }

            subTool.parentTool = targetToolId;

            const count = await SubTool.countDocuments({
                parentTool: targetToolId,
                subToolType: subTool.subToolType
            });
            const typeCode = subTool.subToolType.replace(/\s+/g, '').substring(0, 3).toUpperCase();
            // subTool.code = `${targetTool.code}-${typeCode}${String(count + 1).padStart(3, '0')}`;
        }


        if (!targetToolId) {
            const Tool = require('../models/tool.model');
            const currentTool = await Tool.findById(subTool.parentTool._id).populate('assignedTo', 'name');

            if (!currentTool.assignedTo || currentTool.assignedTo._id.toString() !== employeeId) {
                return res.status(400).json({
                    success: false,
                    message: `Tool hiện tại (${currentTool.name}) chưa được giao cho nhân viên ${newEmployee.name}. Vui lòng chỉ định Tool đích hoặc giao Tool trước.`
                });
            }
        }

        subTool.assignedTo = employeeId;
        subTool.assignedDate = new Date();
        subTool.status = 'Đang sử dụng';
        if (condition) subTool.condition = condition;

        await subTool.save();

        let updatedComponentsCount = 0;
        if (subTool.hasComponents) {
            const components = await Component.find({ subTool: subToolId });

            if (components.length > 0) {
                // Cập nhật từng component
                for (const component of components) {
                    component.parentTool = subTool.parentTool;
                    component.branch = subTool.branch;
                    component.category = subTool.category;
                    component.status = 'Đang sử dụng';
                    component.assignedTo = employeeId;

                    await component.save();
                    updatedComponentsCount++;

                    if (targetToolId && targetToolId !== oldParentTool._id.toString()) {
                        await new ToolHistory({
                            tool: subTool.parentTool,
                            subTool: subToolId,
                            component: component._id,
                            employee: employeeId,
                            action: 'Cập nhật theo SubTool',
                            notes: `Component ${component.name} được chuyển theo SubTool ${subTool.name} sang Tool mới`,
                            performedBy: req.user.id
                        }).save();
                    }
                }

                console.log(`✅ Đã cập nhật ${updatedComponentsCount} components trong SubTool ${subTool.name}`);
            }
        }

        let historyNote = '';

        if (targetToolId && targetToolId !== oldParentTool._id.toString()) {
            historyNote = `Chuyển ${subTool.subToolType} từ ${oldParentTool.name} sang Tool mới và giao cho ${newEmployee.name}`;
            if (oldEmployee) {
                historyNote += ` (từ ${oldEmployee.name})`;
            }
            if (updatedComponentsCount > 0) {
                historyNote += `. Đã cập nhật ${updatedComponentsCount} linh kiện theo`;
            }
        } else if (oldEmployee) {
            historyNote = `Chuyển giao ${subTool.subToolType} từ ${oldEmployee.name} sang ${newEmployee.name}`;
            if (updatedComponentsCount > 0) {
                historyNote += `. ${updatedComponentsCount} linh kiện cũng được chuyển theo`;
            }
        } else {
            historyNote = `Giao ${subTool.subToolType} cho ${newEmployee.name}`;
            if (updatedComponentsCount > 0) {
                historyNote += ` (bao gồm ${updatedComponentsCount} linh kiện)`;
            }
        }

        if (notes) {
            historyNote += `. ${notes}`;
        }

        if (targetToolId && targetToolId !== oldParentTool._id.toString()) {
            const oldHistory = new ToolHistory({
                tool: oldParentTool._id,
                subTool: subToolId,
                employee: oldEmployee?._id || employeeId,
                action: 'Chuyển SubTool',
                conditionBefore: oldCondition,
                conditionAfter: subTool.condition,
                notes: `Chuyển ${subTool.subToolType} ra khỏi ${oldParentTool.name}`,
                performedBy: req.user.id
            });
            await oldHistory.save();
        }

        const newHistory = new ToolHistory({
            tool: subTool.parentTool,
            subTool: subToolId,
            employee: employeeId,
            action: targetToolId && targetToolId !== oldParentTool._id.toString() ? 'Chuyển SubTool vào' : 'Giao',
            conditionBefore: oldCondition,
            conditionAfter: subTool.condition,
            notes: historyNote,
            performedBy: req.user.id
        });
        await newHistory.save();

        const updatedSubTool = await SubTool.findById(subToolId)
            .populate({
                path: 'assignedTo',
                select: 'name email position',
                populate: {
                    path: 'position',
                    select: 'name',
                }
            })
            .populate('parentTool', 'code name')
            .populate('category', 'name')
            .populate('branch', 'name');

        const updatedComponents = await Component.find({ subTool: subToolId })
            .select('_id code name componentType')
            .limit(10); // Chỉ lấy 10 components đầu để hiển thị

        res.json({
            success: true,
            message: targetToolId && targetToolId !== oldParentTool._id.toString()
                ? `Chuyển SubTool và ${updatedComponentsCount} linh kiện sang Tool mới và giao cho ${newEmployee.name} thành công`
                : `Giao SubTool và ${updatedComponentsCount} linh kiện cho ${newEmployee.name} thành công`,
            data: updatedSubTool,
            componentsUpdated: updatedComponentsCount,
            updatedComponents: updatedComponents.map(c => ({
                id: c._id,
                code: c.code,
                name: c.name,
                type: c.componentType
            })),
            changes: {
                oldParentTool: oldParentTool.name,
                newParentTool: updatedSubTool.parentTool.name,
                oldEmployee: oldEmployee?.name || 'Chưa giao',
                newEmployee: newEmployee.name,
                transferred: targetToolId && targetToolId !== oldParentTool._id.toString()
            }
        });
    } catch (error) {
        console.error('Assign sub-tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.revoke = async (req, res) => {
    try {
        const { subToolId, condition, notes } = req.body;

        const subTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name')
            .populate('assignedTo', 'name');

        if (!subTool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy SubTool'
            });
        }

        if (!subTool.assignedTo) {
            return res.status(400).json({
                success: false,
                message: 'SubTool chưa được giao cho ai'
            });
        }

        const employeeId = subTool.assignedTo._id;
        const employeeName = subTool.assignedTo.name;

        subTool.assignedTo = null;
        subTool.assignedDate = null;
        subTool.status = 'Khả dụng';
        if (condition) subTool.condition = condition;
        await subTool.save();

        const history = new ToolHistory({
            tool: subTool.parentTool._id,
            subTool: subToolId,
            employee: employeeId,
            action: 'Thu hồi',
            condition: subTool.condition,
            notes: notes || `Thu hồi ${subTool.subToolType} từ ${employeeName}`,
            performedBy: req.user.id
        });
        await history.save();

        const updatedSubTool = await SubTool.findById(subToolId)
            .populate('parentTool', 'code name');

        res.json({
            success: true,
            message: 'Thu hồi SubTool thành công',
            data: updatedSubTool
        });
    } catch (error) {
        console.error('Revoke sub-tool error:', error);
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

        const subTools = await SubTool.findById(id);

        if (!subTools) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ dụng cụ'
            });
        }

        if (req.user.role === 'manager' && subTools.branch.toString() !== req.user.branchId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền xoá công cụ này'
            });
        }
        subTools.isDelete = true,
        subTools.deletedAt = new Date();
        subTools.deletedBy = req.user.id;

        await subTools.save();

        let componentsDeletedCount = 0;

        const component = await Component.find({
            subTool: id,
            isDelete: false
        });

        if (component && component.length > 0) {
            const componentUpdateResult = await Component.updateMany(
                {
                    subTool: id,
                    isDelete: false,
                },
                {
                    $set: {
                        isDelete: true,
                        deletedAt: new Date(),
                        deletedBy: req.user.id
                    }
                }
            );
            componentsDeletedCount = componentUpdateResult.modifiedCount;

            console.log(`✅ Đã xóa ${componentsDeletedCount} SubTools của Tool ${subTools.name}`);
        }

        res.json({
            success: true,
            message: 'Xoá công cụ thành công',
            data: subTools,
            deletedInfo: {
                components: componentsDeletedCount
            }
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