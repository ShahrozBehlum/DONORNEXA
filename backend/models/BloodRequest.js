const mongoose = require("mongoose");

const bloodRequestSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: true,
    },
    unitsNeeded: { type: Number, required: true, min: 1 },
    // unitsAllocated = units promised by donors who ACCEPTED (used to stop over-allocation)
    unitsAllocated: { type: Number, default: 0, min: 0 },
    // unitsFulfilled = units actually donated (donation marked completed by the hospital)
    unitsFulfilled: { type: Number, default: 0, min: 0 },
    urgency: { type: String, enum: ["Critical", "Urgent", "Normal"], required: true },
    requiredBy: { type: Date, required: true },
    city: { type: mongoose.Schema.Types.ObjectId, ref: "City", required: true },
    ward: { type: String, default: "" },
    notes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Open", "Partially Fulfilled", "Fulfilled", "Cancelled", "Expired"],
      default: "Open",
    },
  },
  { timestamps: true }
);

bloodRequestSchema.index({ status: 1, requiredBy: 1 });
bloodRequestSchema.index({ bloodGroup: 1, city: 1 });

module.exports = mongoose.model("BloodRequest", bloodRequestSchema);
