const ComponentHistory = require('../models/componentHistory.model');

exports.getHistoryBySubTool = async (req, res) => {
  try {
    const { subToolId } = req.params;

    const histories = await ComponentHistory.find({ subTool: subToolId })
      .populate("component", "name type brand model")
      .populate("performedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: histories
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi khi lấy lịch sử linh kiện",
      error: error.message
    });
  }
};
