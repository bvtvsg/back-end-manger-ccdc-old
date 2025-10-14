const Position = require('../models/position.model');


exports.createPosition = async (req, res) => {
    try {
        const position = await Position.create(req.body);
        res.status(201).json({ success: true, data: position });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// Lấy tất cả chức vụ
exports.getAllPositions = async (req, res) => {
    try {
        const positions = await Position.find();
        res.status(200).json({ success: true, data: positions });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Lấy theo ID
exports.getPositionById = async (req, res) => {
    try {
        const position = await Position.findById(req.params.id);
        if (!position) return res.status(404).json({ success: false, message: 'Chức vụ không tồn tại' });
        res.status(200).json({ success: true, data: position });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Cập nhật
exports.updatePosition = async (req, res) => {
    try {
        const position = await Position.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
        if (!position) return res.status(404).json({ success: false, message: 'Chức vụ không tồn tại' });
        res.status(200).json({ success: true, data: position });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// Xóa
exports.deletePosition = async (req, res) => {
    try {
        const position = await Position.findByIdAndDelete(req.params.id);
        if (!position) return res.status(404).json({ success: false, message: 'Chức vụ không tồn tại' });
        res.status(200).json({ success: true, message: 'Xóa thành công' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};