const Tool = require('../models/tool.model');
const Employee = require('../models/employee.model');
const ToolHistory = require('../models/toolhistory.model')
const Category = require('../models/category.model');
const SubTool = require('../models/subTool.model')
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

async function generateToolCode(categoryName) {
    const normalizedName = removeVietnameseTones(categoryName);
    const prefix = normalizedName.replace(/\s+/g, '').toUpperCase();

    const lastTool = await Tool.find({ code: new RegExp(`^${prefix}`) })
        .sort({ code: -1 })
        .limit(1);

    if (lastTool.length === 0) {
        return `${prefix}01`;
    } else {
        const lastCode = lastTool[0].code;
        const match = lastCode.match(/\d+$/);
        let number = 1;
        if (match) {
            number = parseInt(match[0], 10) + 1;
        }
        const numberStr = number.toString().padStart(2, '0');
        return `${prefix}${numberStr}`;
    }
}

exports.getAllTools = async (req, res) => {
    try {
        const { branchId, departmentId, status, category, assignedTo } = req.query;

        let query = { isDelete: false };

        if (req.user.role === 'manager' && req.user.branchId) {
            query.branch = req.user.branchId;
        } else if (branchId) {
            query.branch = branchId;
        }

        if (status) {
            query.status = status;
        }

        if (departmentId) {
            query.departmentId = departmentId;
        }

        if (category) {
            query.category = category;
        }

        if (assignedTo) {
            query.assignedTo = assignedTo
        }

        const tools = await Tool.find(query)
            .populate('branch', 'name code')
            .populate('department', 'name')
            .populate({
                path: 'assignedTo',
                select: 'name department position',
                populate: [
                    {
                        path: 'position',
                        select: 'name',
                    },
                    {
                        path: 'department',
                        select: 'name branch'
                    }
                ]
            })
            .populate('category', 'name')
            .sort({ createdAt: -1 })

        res.json({
            success: true,
            count: tools.length,
            data: tools
        });
    } catch (error) {
        console.error('Get tools error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.getToolById = async (req, res) => {
    try {
        const tool = await Tool.findById(req.params.id)
            .populate('branch', 'name code address')
        populate({
            path: 'assignedTo',
            select: 'name position department email phone',
            populate: {
                path: 'department',
                select: 'name branch'
            }
        })
            .populate('category', 'name')

        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'không tìm thấy công cụ'
            });
        }

        // const history = await ToolHistory.find({ tool: tool._id })
        //     .populate('employee', 'name position')
        //     .populate('performedBy', 'name')
        //     .sort({ actionDate: -1 })
        //     .limit(20);

        res.json({
            success: true,
            data: {
                tool,
                // history,
            }
        });
    } catch (error) {
        console.error('Get tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.getToolsByEmployee = async (req, res) => {
    try {
        const { employeeId } = req.params;

        const tools = await Tool.find({
            assignedTo: employeeId,
            status: 'Đang sử dụng',
            isDelete: false
        })
            .populate('branch', 'name code')
            .populate('category', 'name')
            .populate('assignedTo', 'name code')
            .sort({ assignedDate: -1 });

        res.json({
            success: true,
            count: tools.length,
            data: tools
        });
    } catch (error) {
        console.error('Get employee tools error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.createTool = async (req, res) => {
    try {
        if (req.user.role === 'manager') {
            if (!req.user.branchId) {
                return res.status(400).json({
                    success: false,
                    message: 'Bạn chưa được gán chi nhánh'
                });
            }
            req.body.branch = req.user.branchId;
        }

        const category = await Category.findById(req.body.category);
        if (!category) {
            return res.status(400).json({
                success: false,
                message: 'Danh mục không tồn tại'
            });
        }

        req.body.code = await generateToolCode(category.name)

        const newTool = new Tool(req.body);
        await newTool.save();

        const tool = await Tool.findById(newTool._id)
            .populate('branch', 'name code')
            .populate('category', 'name')
            .populate('assignedTo', 'name code');

        res.status(201).json({
            success: true,
            message: 'Tạo công cụ thành công',
            data: tool
        })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Mã công cụ hoặc số serial đã tồn tại'
            });
        }

        console.error('Create tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
}

exports.updateTool = async (req, res) => {
    try {
        if (req.body.assignedTo === '' || req.body.assignedTo === null) {
            delete req.body.assignedTo;
        }
        const tool = await Tool.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        )
        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ'
            });
        }
        const populatedTool = await Tool.findById(tool._id)
            .populate('branch', 'name code')
            .populate('category', 'name')
            .populate({
                path: 'assignedTo',
                select: 'name code position department',
                populate: {
                    path: 'position',
                    select: 'name',
                },
                populate: {
                    path: 'department',
                    select: 'name',
                }
            });

        res.json({
            success: true,
            message: 'Cập nhật công cụ thành công',
            data: populatedTool
        });
    } catch (error) {
        console.error('Update tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.deleteTool = async (req, res) => {
    try {
        const tool = await Tool.findById(req.params.id);

        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ'
            });
        }

        // Không cho xóa nếu đang được giao
        if (tool.status === 'Đang sử dụng' && tool.assignedTo) {
            return res.status(400).json({
                success: false,
                message: 'Không thể xóa công cụ đang được sử dụng. Vui lòng thu hồi trước.'
            });
        }

        await Tool.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Xóa công cụ thành công'
        });
    } catch (error) {
        console.error('Delete tool error:', error);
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

        const tool = await Tool.findById(id);

        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ dụng cụ'
            });
        }

        if (req.user.role === 'manager' && tool.branch.toString() !== req.user.branchId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền xoá công cụ này'
            });
        }
        tool.isDelete = true,
            tool.deletedAt = new Date();
        tool.deletedBy = req.user.id;

        await tool.save();

        let subToolsDeletedCount = 0;
        let componentsDeletedCount = 0;

        const subTools = await SubTool.find({
            parentTool: id,
            isDelete: false
        });

        const subToolIds = subTools.map(s => s._id);

        if (subTools && subTools.length > 0) {
            const subToolUpdateResult = await SubTool.updateMany(
                {
                    parentTool: id,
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
            subToolsDeletedCount = subToolUpdateResult.modifiedCount;

            console.log(`✅ Đã xóa ${subToolsDeletedCount} SubTools của Tool ${tool.name}`);
        }

        const components = await Component.find({
            $or: [
                { parentTool: id },
                { subTool: { $in: subToolIds } },
            ],
            isDelete: false
        });

        if (components && components.length > 0) {
            const componentUpdateResult = await Component.updateMany(
                {
                    $or: [
                        { parentTool: id },
                        { subTool: { $in: subToolIds } }
                    ],
                    isDelete: false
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

            console.log(`✅ Đã xóa ${componentsDeletedCount} Components của Tool ${tool.name}`);
        }

        res.json({
            success: true,
            message: 'Xoá công cụ thành công',
            data: tool,
            deletedInfo: {
                subTools: subToolsDeletedCount,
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

exports.restoreTool = async (req, res) => {
    try {
        const { id } = req.params;

        const tool = await Tool.findById(id);

        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ'
            });
        }

        tool.isDelete = false;
        tool.deletedAt = null;
        tool.deletedBy = null;
        tool.restoredAt = new Date();
        tool.restoredBy = req.user.id
        await tool.save();

        let subToolsRestoreCount = 0;
        let componentsRestoreCount = 0;

        const subTools = await SubTool.find({
            parentTool: id,
        });

        const subToolIds = subTools.map(s => s._id);

        if (subTools && subTools.length > 0) {
            const subToolUpdateResult = await SubTool.updateMany(
                {
                    parentTool: id,
                },
                {
                    $set: {
                        isDelete: false,
                        deletedAt: null,
                        deletedBy: null,
                        restoredAt: new Date(),
                        restoredBy: req.user.id
                    }
                }
            );
            subToolsRestoreCount = subToolUpdateResult.modifiedCount;

            console.log(`✅ Đã khôi phục ${subToolsRestoreCount} SubTool của Tool ${tool.name}`);
        }

        const components = await Component.find({
            $or: [
                { parentTool: id },
                { subTool: { $in: subToolIds } },
            ],
        });

        if (components && components.length > 0) {
            const componentUpdateResult = await Component.updateMany(
                {
                    $or: [
                        { parentTool: id },
                        { subTool: { $in: subToolIds } }
                    ],
                },
                {
                    $set: {
                        isDelete: false,
                        deletedAt: null,
                        deletedBy: null,
                        restoredAt: new Date(),
                        restoredBy: req.user.id
                    }
                }
            );
            componentsRestoreCount = componentUpdateResult.modifiedCount;

            console.log(`✅ Đã khôi ${componentsRestoreCount} Components của Tool ${tool.name}`);
        }

        res.json({
            success: true,
            message: 'Khôi phục công cụ thành công',
            data: tool
        });
    } catch (error) {
        console.error('Restore tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.getDeletedTools = async (req, res) => {
    try {
        const { page = 1, limit = 10, branchId } = req.query;

        let query = { isDelete: true };

        if (req.user.role === 'manager' && req.user.branchId) {
            query.branch = req.user.branchId;
        } else if (branchId) {
            query.branch = branchId;
        }

        const tools = await Tool.find(query)
            .populate('branch', 'name code')
            .populate('assignedTo', 'name code')
            .populate('deletedBy', 'name')
            .sort({ deletedAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const count = await Tool.countDocuments(query);

        res.json({
            success: true,
            data: tools,
            totalPages: Math.ceil(count / limit),
            currentPage: page,
            total: count
        });
    } catch (error) {
        console.error('Get deleted tools error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.assignTool = async (req, res) => {
    try {
        const { toolId, employeeId, condition, notes } = req.body;

        const tool = await Tool.findById(toolId)
            .populate('assignedTo', 'name code position');
        const employee = await Employee.findById(employeeId)
            .populate('department', 'name')
            .populate('position', 'name');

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

        if (tool.assignedTo && tool.assignedTo._id.toString() === employeeId) {
            return res.status(400).json({
                success: false,
                message: 'Công cụ đã được giao cho nhân viên này rồi'
            });
        }

        const assignHistory = new ToolHistory({
            tool: toolId,
            employee: employeeId,
            action: tool.assignedTo ? 'Chuyển giao' : 'Giao',
            condition: condition || tool.condition,
            notes: notes || (tool.assignedTo ? `Chuyển giao từ ${tool.assignedTo.name} sang ${employee.name}` : `Giao công cụ cho ${employee.name}`),
            performedBy: req.user.id
        });
        await assignHistory.save();

        const updateData = {
            assignedTo: employeeId,
            assignedDate: new Date(),
            status: 'Đang sử dụng'
        };

        if (condition) {
            updateData.condition = condition;
        }

        await Tool.findByIdAndUpdate(toolId, updateData, { new: true });

        const subTools = await SubTool.find({ parentTool: toolId });

        let subToolsUpdatedCount = 0;
        let componentsUpdatedCount = 0;

        if (subTools && subTools.length > 0) {
            const subToolHistories = subTools.map(subTool =>
                new ToolHistory({
                    tool: subTool._id,
                    subTool: subTool._id,
                    employee: employeeId,
                    action: subTool.assignedTo ? 'Chuyển giao' : 'Giao',
                    condition: condition || subTool.condition,
                    conditionBefore: subTool.condition,
                    conditionAfter: condition || subTool.condition,
                    notes: notes || (subTool.assignedTo ? `Chuyển giao từ ${subTool.assignedTo?.name || 'N/A'} sang ${employee.name}` : `Giao công cụ phụ cho ${employee.name}`),
                    performedBy: req.user.id
                })
            )
            await ToolHistory.insertMany(subToolHistories);

            const subToolUpdatedata = {
                assignedTo: employeeId,
                assignedDate: new Date(),
                status: 'Đang sử dụng'
            }

            if (condition) {
                subToolUpdatedata.condition = condition;
            }

            const updateResult = await SubTool.updateMany(
                { parentTool: toolId },
                subToolUpdatedata
            );
            subToolsUpdatedCount = updateResult.modifiedCount;
        };

        const components = await Component.find({
            parentTool: toolId
        });

        if (components && components.length > 0) {
            const componentHistories = components.map(component =>
                new ToolHistory({
                    tool: toolId,
                    subTool: component.subTool,
                    component: component._id,
                    employee: employeeId,
                    action: component.assignedTo ? 'Chuyển giao' : 'Giao',
                    condition: condition || component.condition,
                    conditionBefore: component.condition,
                    conditionAfter: condition || component.condition,
                    notes: `Linh kiện ${component.name} được chuyển theo CCDC ${tool.name}`,
                    performedBy: req.user.id
                })
            );
            await ToolHistory.insertMany(componentHistories);

            const componentUpdatedData = {
                assignedTo: employeeId,
                assignedDate: new Date(),
                status: 'Đang sử dụng'
            };

            if (condition) {
                componentUpdatedData.condition = condition;
            }

            const componentUpdateResult = await Component.updateMany(
                { parentTool: toolId },
                componentUpdatedData
            )

            componentsUpdatedCount = componentUpdateResult.modifiedCount;
            console.log(`✅ Đã cập nhật ${componentsUpdatedCount} components trong Tool ${tool.name}`);
        }

        const updatedTool = await Tool.findById(toolId)
            .populate('branch', 'name code')
            .populate('category', 'name')
            .populate({
                path: 'assignedTo',
                select: 'name code position email',
                populate: {
                    path: 'position',
                    select: 'name'
                }
            })

        res.json({
            success: true,
            message: tool.assignedTo ? 'Chuyển giao công cụ thành công' : 'Giao công cụ thành công',
            data: updatedTool,
            subToolsInfo: {
                total: subTools.length,
                updated: subToolsUpdatedCount
            },
            componentsInfo: {
                updated: componentsUpdatedCount
            }
        });
    } catch (error) {
        console.error('Assign tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.revokeTool = async (req, res) => {
    try {
        const { toolId, condition, notes } = req.body;

        const tool = await Tool.findById(toolId)
            .populate('assignedTo', 'name code position');

        if (!tool) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy công cụ'
            });
        }

        if (!tool.assignedTo) {
            return res.status(400).json({
                success: false,
                message: 'Công cụ chưa được giao cho ai'
            });
        }

        const employeeId = tool.assignedTo._id;

        const history = new ToolHistory({
            tool: toolId,
            employee: employeeId,
            action: 'Thu hồi',
            condition: condition || tool.condition,
            notes,
            performedBy: req.user.id
        });
        await history.save();

        const updateData = {
            assignedTo: null,
            assignedDate: null,
            status: 'Khả dụng'
        };

        if (condition) {
            updateData.condition = condition;
        }

        await Tool.findByIdAndUpdate(toolId, updateData, { new: true });

        const updatedTool = await Tool.findById(toolId)
            .populate('branch', 'name code')
            .populate('category', 'name');

        res.json({
            success: true,
            message: 'Thu hồi công cụ thành công',
            data: updatedTool
        });
    } catch (error) {
        console.error('Revoke tool error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};

exports.getToolStatistics = async (req, res) => {
    try {
        const { branchId } = req.query;

        let query = {};
        if (req.user.role === 'manager' && req.user.branchId) {
            query.branch = req.user.branchId;
        } else if (branchId) {
            query.branch = branchId;
        }

        const totalTools = await Tool.countDocuments(query);

        const statusStats = await Tool.aggregate([
            { $match: query },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ]);

        const categoryStats = await Tool.aggregate([
            { $match: query },
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 },
                    totalValue: { $sum: '$purchasePrice' }
                }
            },
            { $sort: { count: -1 } }
        ]);

        res.json({
            success: true,
            data: {
                totalTools,
                statusStats,
                categoryStats
            }
        });
    } catch (error) {
        console.error('Get tool statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Lỗi server',
            error: error.message
        });
    }
};