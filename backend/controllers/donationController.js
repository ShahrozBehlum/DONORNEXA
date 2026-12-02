// Donation APIs: complete a donation, list donations, view one donation
const Donation = require("../models/Donation");
const RequestMatch = require("../models/RequestMatch");
const BloodRequest = require("../models/BloodRequest");
const BloodInventory = require("../models/BloodInventory");
const Hospital = require("../models/Hospital");
const Donor = require("../models/Donor");

const createAuditLog = require("../utils/auditLog");
const createNotification = require("../utils/notify");
const { getPagination } = require("../utils/pagination");

const activeStatuses = ["Open", "Partially Fulfilled"];

// POST /api/donations   body: { matchId }
// The hospital marks the donation of an ACCEPTED donor as completed.
async function completeDonation(req, res) {
  let donation = null;
  let match = null;

  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });

    if (!req.body.matchId) {
      return res.status(400).json({ message: "matchId is required" });
    }

    match = await RequestMatch.findById(req.body.matchId).populate("donor");
    if (!match) return res.status(404).json({ message: "Match not found" });

    const request = await BloodRequest.findById(match.request);
    if (!request) return res.status(404).json({ message: "Blood request not found" });

    // The request must belong to this hospital
    if (String(request.hospital) !== String(hospital._id)) {
      return res.status(403).json({ message: "This is not your request" });
    }
    if (match.status !== "accepted") {
      return res.status(400).json({ message: "Only donors who accepted the request can be marked as donated" });
    }
    if (!activeStatuses.includes(request.status)) {
      return res.status(400).json({ message: "This request is no longer active" });
    }

    // STEP 1 (atomic): accepted -> donated. Prevents completing the same donation twice.
    const claimed = await RequestMatch.findOneAndUpdate(
      { _id: match._id, status: "accepted" },
      { status: "donated" }
    );
    if (!claimed) {
      return res.status(400).json({ message: "This donation was already completed" });
    }

    // STEP 2: create the donation record
    const donor = match.donor;
    donation = await Donation.create({
      match: match._id,
      request: request._id,
      donor: donor._id,
      hospital: hospital._id,
      bloodGroup: donor.bloodGroup, // the blood group that was actually donated
      units: 1,
      donatedOn: new Date(),
      verifiedBy: req.user._id,
    });

    // STEP 3: update the donor (last donation date + donation count)
    await Donor.findByIdAndUpdate(donor._id, {
      lastDonationDate: new Date(),
      $inc: { totalDonations: 1 },
    });

    // STEP 4: update the hospital inventory (+1 unit). "upsert" creates the row if missing.
    await BloodInventory.findOneAndUpdate(
      { hospital: hospital._id, bloodGroup: donor.bloodGroup },
      { $inc: { unitsAvailable: 1 } },
      { upsert: true, new: true }
    );

    // STEP 5: update fulfilled units and the request status
    const updatedRequest = await BloodRequest.findByIdAndUpdate(
      request._id,
      { $inc: { unitsFulfilled: 1 } },
      { new: true }
    );

    let newStatus = "Partially Fulfilled";
    if (updatedRequest.unitsFulfilled >= updatedRequest.unitsNeeded) {
      newStatus = "Fulfilled";
    }
    if (updatedRequest.status !== newStatus) {
      const oldStatus = updatedRequest.status;
      updatedRequest.status = newStatus;
      await updatedRequest.save();
      await createAuditLog(req.user._id, "Request Status Change", "BloodRequest", oldStatus, newStatus, req);
    }

    // STEP 6: notification + audit log
    await createNotification(donor.user, "Your donation at " + hospital.hospitalName + " was completed. Thank you for saving a life!");
    await createAuditLog(req.user._id, "Donation Completion", "Donation", "accepted", "donated", req);

    res.status(201).json({ message: "Donation marked as completed", donation: donation, requestStatus: updatedRequest.status });
  } catch (error) {
    console.log(error);
    // Try to undo what we can, so the hospital can try again
    try {
      if (donation) await Donation.findByIdAndDelete(donation._id);
      if (match) await RequestMatch.findOneAndUpdate({ _id: match._id, status: "donated" }, { status: "accepted" });
    } catch (undoError) {
      console.log("Undo failed: " + undoError.message);
    }
    res.status(500).json({ message: "Could not complete the donation. Please try again." });
  }
}

// GET /api/donations  (admin = all, hospital = own, donor = own)
async function getDonations(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
      filter.hospital = hospital._id;
    }
    if (req.user.role === "donor") {
      const donor = await Donor.findOne({ user: req.user._id });
      if (!donor) return res.status(404).json({ message: "Donor profile not found" });
      filter.donor = donor._id;
    }
    if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;

    const total = await Donation.countDocuments(filter);
    const donations = await Donation.find(filter)
      .populate({ path: "donor", select: "bloodGroup", populate: { path: "user", select: "name" } })
      .populate("hospital", "hospitalName")
      .populate("request", "bloodGroup urgency")
      .sort({ donatedOn: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ donations: donations, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load donations" });
  }
}

// GET /api/donations/:id
async function getDonationById(req, res) {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate({ path: "donor", select: "bloodGroup user", populate: { path: "user", select: "name" } })
      .populate("hospital", "hospitalName user")
      .populate("request", "bloodGroup urgency");
    if (!donation) return res.status(404).json({ message: "Donation not found" });

    // Only admin, the donor, or the hospital of this donation can see it
    if (req.user.role === "hospital" && String(donation.hospital.user) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not allowed" });
    }
    if (req.user.role === "donor" && String(donation.donor.user._id) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not allowed" });
    }

    res.json({ donation: donation });
  } catch (error) {
    res.status(400).json({ message: "Invalid donation id" });
  }
}

module.exports = { completeDonation, getDonations, getDonationById };
