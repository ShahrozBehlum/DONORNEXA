// One record = one donor that was matched to one blood request
const mongoose = require("mongoose");

const requestMatchSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest", required: true },
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true },
    score: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["notified", "accepted", "declined", "no_response", "donated"],
      default: "notified",
    },
    declineReason: { type: String, default: "" },
    respondedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// A donor can be matched only once to the same request (prevents duplicates)
requestMatchSchema.index({ request: 1, donor: 1 }, { unique: true });

module.exports = mongoose.model("RequestMatch", requestMatchSchema);
