const mongoose = require("mongoose");

const componentHistorySchema = new mongoose.Schema({
  component: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Component",
    required: true,
  },
  subTool: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "SubTool",
  },
  action: {
    type: String,
    enum: ["Thêm", "Thay thế", "Nâng cấp", "Xóa", "Bảo trì"],
    required: true,
  },
  oldSpecification: {
    type: Map,
    of: String,
  },
  newSpecification: {
    type: Map,
    of: String,
  },
  notes: String,
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
}, { timestamps: true });

module.exports = mongoose.model("ComponentHistory", componentHistorySchema);
