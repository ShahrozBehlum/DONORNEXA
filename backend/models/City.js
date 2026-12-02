const mongoose = require("mongoose");

const citySchema = new mongoose.Schema(
  {
    cityName: { type: String, required: true, unique: true, trim: true },
    province: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("City", citySchema);
