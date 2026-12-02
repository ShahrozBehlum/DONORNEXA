// Donor APIs: list, view, edit, delete, availability, history, dashboard
const fs = require("fs");
const path = require("path");

const Donor = require("../models/Donor");
const User = require("../models/User");
const City = require("../models/City");
const Donation = require("../models/Donation");
const RequestMatch = require("../models/RequestMatch");
const Notification = require("../models/Notification");

const createAuditLog = require("../utils/auditLog");
const { validateDonorProfileUpdate, calculateAge } = require("../utils/validators");
const { getCooldownDays, getNextEligibleDate, checkDonorEligibility } = require("../utils/donorEligibility");
const { getPagination, escapeRegex } = require("../utils/pagination");

// A donor can only touch their OWN profile. Admin can touch any.
function canAccessDonor(req, donor) {
  if (req.user.role === "admin") return true;
  return String(donor.user._id || donor.user) === String(req.user._id);
}

// Badges depend on total completed donations
function getBadges(totalDonations) {
  return [
    { name: "First Donation", earned: totalDonations >= 1 },
    { name: "5 Donations", earned: totalDonations >= 5 },
    { name: "10 Donations", earned: totalDonations >= 10 },
  ];
}

// Removes a file that was uploaded by mistake
function removeFile(file) {
  if (file) fs.unlink(file.path, function () {});
}

// GET /api/donors  (admin) - search, filter, sort, pagination
async function getDonors(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;
    if (req.query.city) filter.city = req.query.city;

    // Search by donor name or email (these are stored in the User collection)
    if (req.query.search) {
      const regex = new RegExp(escapeRegex(req.query.search), "i");
      const users = await User.find({ role: "donor", $or: [{ name: regex }, { email: regex }] }).select("_id");
      filter.user = { $in: users.map(function (u) { return u._id; }) };
    }

    // Sorting: ?sort=oldest (default is newest first)
    let sortOrder = { createdAt: -1 };
    if (req.query.sort === "oldest") sortOrder = { createdAt: 1 };
    if (req.query.sort === "donations") sortOrder = { totalDonations: -1 };

    const total = await Donor.countDocuments(filter);
    const donors = await Donor.find(filter)
      .populate("user", "name email status")
      .populate("city", "cityName")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    res.json({ donors: donors, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load donors" });
  }
}

// GET /api/donors/:id
async function getDonorById(req, res) {
  try {
    const donor = await Donor.findById(req.params.id)
      .populate("user", "name email status")
      .populate("city", "cityName province");
    if (!donor) return res.status(404).json({ message: "Donor not found" });
    if (!canAccessDonor(req, donor)) return res.status(403).json({ message: "Not allowed" });

    const cooldownDays = await getCooldownDays();
    const eligibility = checkDonorEligibility(donor, cooldownDays);

    res.json({
      donor: donor,
      age: calculateAge(donor.dateOfBirth),
      eligibility: eligibility,
      badges: getBadges(donor.totalDonations),
    });
  } catch (error) {
    res.status(400).json({ message: "Invalid donor id" });
  }
}

// PUT /api/donors/:id  (form data, photo is optional)
async function updateDonor(req, res) {
  // A licence file makes no sense here, delete it if someone sent it
  if (req.files && req.files.licenceFile) removeFile(req.files.licenceFile[0]);
  const newPhoto = req.files && req.files.photo ? req.files.photo[0] : null;

  try {
    const donor = await Donor.findById(req.params.id);
    if (!donor) {
      removeFile(newPhoto);
      return res.status(404).json({ message: "Donor not found" });
    }
    if (!canAccessDonor(req, donor)) {
      removeFile(newPhoto);
      return res.status(403).json({ message: "Not allowed" });
    }

    const body = req.body;
    const errors = validateDonorProfileUpdate(body);
    if (Object.keys(errors).length > 0) {
      removeFile(newPhoto);
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    const city = await City.findById(body.city);
    if (!city) {
      removeFile(newPhoto);
      return res.status(400).json({ message: "Selected city not found", errors: { city: "Selected city not found" } });
    }

    // Replace the old photo if a new one was uploaded
    if (newPhoto) {
      if (donor.photo) {
        fs.unlink(path.join(__dirname, "..", donor.photo), function () {});
      }
      donor.photo = "uploads/photos/" + newPhoto.filename;
    }

    donor.phone = body.phone;
    donor.dateOfBirth = body.dateOfBirth;
    donor.gender = body.gender;
    donor.bloodGroup = body.bloodGroup;
    donor.weight = Number(body.weight);
    donor.city = body.city;
    donor.address = body.address.trim();
    donor.lastDonationDate = body.lastDonationDate ? body.lastDonationDate : null;
    if (body.isAvailable !== undefined) {
      donor.isAvailable = body.isAvailable === "true" || body.isAvailable === true;
    }
    await donor.save();

    // The donor's name is stored in the User collection
    await User.findByIdAndUpdate(donor.user, { name: body.name.trim() });

    await createAuditLog(req.user._id, "Donor Profile Updated", "Donor", "", donor._id, req);
    res.json({ message: "Profile updated successfully", donor: donor });
  } catch (error) {
    removeFile(newPhoto);
    console.log(error);
    res.status(500).json({ message: "Could not update profile" });
  }
}

// DELETE /api/donors/:id  (admin only)
async function deleteDonor(req, res) {
  try {
    const donor = await Donor.findById(req.params.id);
    if (!donor) return res.status(404).json({ message: "Donor not found" });

    // Donation records must stay for hospital history, so block instead of delete
    const donationCount = await Donation.countDocuments({ donor: donor._id });
    if (donationCount > 0) {
      return res.status(400).json({ message: "This donor has donation records. Block the user instead of deleting." });
    }

    await RequestMatch.deleteMany({ donor: donor._id });
    await Notification.deleteMany({ user: donor.user });
    await Donor.findByIdAndDelete(donor._id);
    await User.findByIdAndDelete(donor.user);

    await createAuditLog(req.user._id, "Donor Deleted", "Donor", donor._id, "", req);
    res.json({ message: "Donor deleted" });
  } catch (error) {
    res.status(400).json({ message: "Could not delete donor" });
  }
}

// PUT /api/donors/:id/availability   body: { isAvailable: true/false }
async function updateAvailability(req, res) {
  try {
    const donor = await Donor.findById(req.params.id);
    if (!donor) return res.status(404).json({ message: "Donor not found" });
    if (!canAccessDonor(req, donor)) return res.status(403).json({ message: "Not allowed" });

    if (typeof req.body.isAvailable !== "boolean") {
      return res.status(400).json({ message: "isAvailable must be true or false" });
    }

    donor.isAvailable = req.body.isAvailable;
    await donor.save();
    res.json({ message: donor.isAvailable ? "You are now available" : "You are now unavailable", isAvailable: donor.isAvailable });
  } catch (error) {
    res.status(400).json({ message: "Could not update availability" });
  }
}

// GET /api/donors/:id/history
async function getDonorHistory(req, res) {
  try {
    const donor = await Donor.findById(req.params.id);
    if (!donor) return res.status(404).json({ message: "Donor not found" });
    if (!canAccessDonor(req, donor)) return res.status(403).json({ message: "Not allowed" });

    const donations = await Donation.find({ donor: donor._id })
      .populate("hospital", "hospitalName")
      .sort({ donatedOn: -1 });

    res.json({ donations: donations });
  } catch (error) {
    res.status(400).json({ message: "Could not load history" });
  }
}

// GET /api/donors/me/dashboard  (logged-in donor)
async function getMyDashboard(req, res) {
  try {
    const donor = await Donor.findOne({ user: req.user._id })
      .populate("city", "cityName province");
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    const cooldownDays = await getCooldownDays();
    const eligibility = checkDonorEligibility(donor, cooldownDays);
    const pendingRequests = await RequestMatch.countDocuments({ donor: donor._id, status: "notified" });
    const recentDonations = await Donation.find({ donor: donor._id })
      .populate("hospital", "hospitalName")
      .sort({ donatedOn: -1 })
      .limit(5);

    res.json({
      donor: donor,
      name: req.user.name,
      email: req.user.email,
      age: calculateAge(donor.dateOfBirth),
      eligibleAgainOn: getNextEligibleDate(donor.lastDonationDate, cooldownDays),
      eligibility: eligibility,
      totalDonations: donor.totalDonations,
      pendingRequests: pendingRequests,
      badges: getBadges(donor.totalDonations),
      recentDonations: recentDonations,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load dashboard" });
  }
}

module.exports = {
  getDonors, getDonorById, updateDonor, deleteDonor,
  updateAvailability, getDonorHistory, getMyDashboard, getBadges,
};
