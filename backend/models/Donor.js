const mongoose = require("mongoose");

const donorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    phone: { type: String, required: true },
    cnic: { type: String, required: true, unique: true },
    dateOfBirth: { type: Date, required: true }, // age is calculated from this
    gender: { type: String, enum: ["Male", "Female", "Other"], required: true },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: true,
    },
    weight: { type: Number, required: true },
    city: { type: mongoose.Schema.Types.ObjectId, ref: "City", required: true },
    address: { type: String, required: true },
    lastDonationDate: { type: Date, default: null },
    photo: { type: String, default: "" },
    isAvailable: { type: Boolean, default: true },
    totalDonations: { type: Number, default: 0 },
    // Used for the "response rate" part of the matching score
    totalNotified: { type: Number, default: 0 },
    totalResponded: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Indexes on fields we search/filter often
donorSchema.index({ bloodGroup: 1, city: 1 });

module.exports = mongoose.model("Donor", donorSchema);
