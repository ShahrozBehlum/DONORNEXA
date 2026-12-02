// Hospital APIs: list, view, edit, verify, reject, licence file
const path = require("path");

const Hospital = require("../models/Hospital");
const User = require("../models/User");
const City = require("../models/City");
const BloodRequest = require("../models/BloodRequest");
const RequestMatch = require("../models/RequestMatch");
const BloodInventory = require("../models/BloodInventory");

const createAuditLog = require("../utils/auditLog");
const createNotification = require("../utils/notify");
const { validateHospitalProfileUpdate } = require("../utils/validators");
const { getPagination, escapeRegex } = require("../utils/pagination");

// A hospital can only touch its OWN profile. Admin can touch any.
function canAccessHospital(req, hospital) {
  if (req.user.role === "admin") return true;
  return String(hospital.user._id || hospital.user) === String(req.user._id);
}

// GET /api/hospitals  (admin) - search, filter by status, pagination
async function getHospitals(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.status) filter.verificationStatus = req.query.status;
    if (req.query.city) filter.city = req.query.city;
    if (req.query.search) {
      const regex = new RegExp(escapeRegex(req.query.search), "i");
      filter.$or = [{ hospitalName: regex }, { licenceNumber: regex }];
    }

    let sortOrder = { createdAt: -1 };
    if (req.query.sort === "oldest") sortOrder = { createdAt: 1 };
    if (req.query.sort === "name") sortOrder = { hospitalName: 1 };

    const total = await Hospital.countDocuments(filter);
    const hospitals = await Hospital.find(filter)
      .populate("user", "email status")
      .populate("city", "cityName")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    res.json({ hospitals: hospitals, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load hospitals" });
  }
}

// GET /api/hospitals/me  (logged-in hospital)
async function getMyHospital(req, res) {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id })
      .populate("user", "email status")
      .populate("city", "cityName province");
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
    res.json({ hospital: hospital });
  } catch (error) {
    res.status(500).json({ message: "Could not load profile" });
  }
}

// GET /api/hospitals/:id
async function getHospitalById(req, res) {
  try {
    const hospital = await Hospital.findById(req.params.id)
      .populate("user", "email status")
      .populate("city", "cityName province");
    if (!hospital) return res.status(404).json({ message: "Hospital not found" });
    if (!canAccessHospital(req, hospital)) return res.status(403).json({ message: "Not allowed" });
    res.json({ hospital: hospital });
  } catch (error) {
    res.status(400).json({ message: "Invalid hospital id" });
  }
}

// PUT /api/hospitals/:id  (licence number and status cannot be edited here)
async function updateHospital(req, res) {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ message: "Hospital not found" });
    if (!canAccessHospital(req, hospital)) return res.status(403).json({ message: "Not allowed" });

    const body = req.body;
    const errors = validateHospitalProfileUpdate(body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    const city = await City.findById(body.city);
    if (!city) {
      return res.status(400).json({ message: "Selected city not found", errors: { city: "Selected city not found" } });
    }

    hospital.hospitalName = body.hospitalName.trim();
    hospital.phone = body.phone;
    hospital.city = body.city;
    hospital.address = body.address.trim();
    await hospital.save();

    // The hospital name is also stored as the user's name
    await User.findByIdAndUpdate(hospital.user, { name: body.hospitalName.trim() });

    await createAuditLog(req.user._id, "Hospital Profile Updated", "Hospital", "", hospital._id, req);
    res.json({ message: "Hospital profile updated", hospital: hospital });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not update hospital" });
  }
}

// PUT /api/hospitals/:id/verify  (admin)
async function verifyHospital(req, res) {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ message: "Hospital not found" });
    if (hospital.verificationStatus === "verified") {
      return res.status(400).json({ message: "Hospital is already verified" });
    }

    const oldStatus = hospital.verificationStatus;
    hospital.verificationStatus = "verified";
    await hospital.save();

    await createAuditLog(req.user._id, "Hospital Verification", "Hospital", oldStatus, "verified", req);
    await createNotification(hospital.user, "Your hospital has been verified. You can now create blood requests.");

    res.json({ message: "Hospital verified successfully", hospital: hospital });
  } catch (error) {
    res.status(400).json({ message: "Could not verify hospital" });
  }
}

// PUT /api/hospitals/:id/reject  (admin)  body: { reason } is optional
async function rejectHospital(req, res) {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ message: "Hospital not found" });
    if (hospital.verificationStatus === "rejected") {
      return res.status(400).json({ message: "Hospital is already rejected" });
    }

    const oldStatus = hospital.verificationStatus;
    hospital.verificationStatus = "rejected";
    await hospital.save();

    let message = "Your hospital registration was rejected.";
    if (req.body.reason) message = message + " Reason: " + req.body.reason;

    await createAuditLog(req.user._id, "Hospital Rejection", "Hospital", oldStatus, "rejected", req);
    await createNotification(hospital.user, message);

    res.json({ message: "Hospital rejected", hospital: hospital });
  } catch (error) {
    res.status(400).json({ message: "Could not reject hospital" });
  }
}

// GET /api/hospitals/:id/licence  (admin) - sends the licence PDF
async function getLicenceFile(req, res) {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ message: "Hospital not found" });

    const filePath = path.join(__dirname, "..", hospital.licenceFile);
    res.sendFile(filePath, function (error) {
      if (error && !res.headersSent) {
        res.status(404).json({ message: "Licence file not found" });
      }
    });
  } catch (error) {
    res.status(400).json({ message: "Invalid hospital id" });
  }
}

// GET /api/hospitals/me/dashboard  (logged-in hospital)
async function getMyDashboard(req, res) {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id }).populate("city", "cityName");
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });

    const totalRequests = await BloodRequest.countDocuments({ hospital: hospital._id });
    const activeRequests = await BloodRequest.countDocuments({
      hospital: hospital._id,
      status: { $in: ["Open", "Partially Fulfilled"] },
    });
    const fulfilledRequests = await BloodRequest.countDocuments({ hospital: hospital._id, status: "Fulfilled" });

    // Pending donor responses = matches still waiting on this hospital's active requests
    const activeRequestList = await BloodRequest.find({
      hospital: hospital._id,
      status: { $in: ["Open", "Partially Fulfilled"] },
    }).select("_id");
    const activeIds = activeRequestList.map(function (r) { return r._id; });
    const pendingResponses = await RequestMatch.countDocuments({ request: { $in: activeIds }, status: "notified" });

    const inventory = await BloodInventory.find({ hospital: hospital._id }).sort({ bloodGroup: 1 });

    res.json({
      hospital: hospital,
      totalRequests: totalRequests,
      activeRequests: activeRequests,
      fulfilledRequests: fulfilledRequests,
      pendingResponses: pendingResponses,
      inventory: inventory,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load dashboard" });
  }
}

module.exports = { getHospitals, getMyHospital, getHospitalById, updateHospital, verifyHospital, rejectHospital, getLicenceFile, getMyDashboard };
