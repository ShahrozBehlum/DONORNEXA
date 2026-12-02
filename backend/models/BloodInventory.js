const mongoose = require("mongoose");

const bloodInventorySchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: true,
    },
    unitsAvailable: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true } // updatedAt works as "Last Updated"
);

// One row per hospital per blood group
bloodInventorySchema.index({ hospital: 1, bloodGroup: 1 }, { unique: true });

module.exports = mongoose.model("BloodInventory", bloodInventorySchema);
