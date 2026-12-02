const mongoose = require("mongoose");

const hospitalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    hospitalName: { type: String, required: true, trim: true },
    licenceNumber: { type: String, required: true, unique: true, trim: true },
    licenceFile: { type: String, required: true }, // path of uploaded PDF
    phone: { type: String, required: true },
    city: { type: mongoose.Schema.Types.ObjectId, ref: "City", required: true },
    address: { type: String, required: true },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    trustScore: { type: Number, default: 100 },
    cancellationCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hospital", hospitalSchema);
