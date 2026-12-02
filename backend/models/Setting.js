// System settings controlled by the admin (for example the cool-down days)
const mongoose = require("mongoose");

const settingSchema = new mongoose.Schema({
  cooldownDays: { type: Number, default: 90, min: 1 },
});

module.exports = mongoose.model("Setting", settingSchema);
