const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: "RequestMatch", required: true, unique: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest", required: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    bloodGroup: { type: String, required: true },
    units: { type: Number, default: 1 },
    donatedOn: { type: Date, default: Date.now },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donation", donationSchema);
