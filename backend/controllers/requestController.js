// Blood request APIs: create, list, edit, cancel, close, delete,
// matched donors, donor accept / decline, public emergencies.
const BloodRequest = require("../models/BloodRequest");
const RequestMatch = require("../models/RequestMatch");
const Notification = require("../models/Notification");
const Hospital = require("../models/Hospital");
const Donor = require("../models/Donor");
const Donation = require("../models/Donation");
const City = require("../models/City");

const createAuditLog = require("../utils/auditLog");
const createNotification = require("../utils/notify");
const expireOldRequests = require("../utils/requestExpiry");
const { bloodGroups } = require("../utils/validators");
const { findMatchingDonors } = require("../utils/donorMatching");
const { getCooldownDays, checkDonorEligibility } = require("../utils/donorEligibility");
const { getPagination } = require("../utils/pagination");

const activeStatuses = ["Open", "Partially Fulfilled"];

// ---------- small helper functions ----------

// 0300-1234567  ->  03**-*******
function maskPhone(phone) {
  return phone.substring(0, 2) + "**-*******";
}

function validateRequestFields(body) {
  const errors = {};

  if (!bloodGroups.includes(body.bloodGroup)) {
    errors.bloodGroup = "Please select a blood group";
  }
  if (!body.city) {
    errors.city = "Please select a city";
  }
  return Object.assign(errors, validateEditableFields(body));
}

// Fields that can be changed later (used by create AND edit)
function validateEditableFields(body) {
  const errors = {};

  const units = Number(body.unitsNeeded);
  if (!Number.isInteger(units) || units < 1 || units > 20) {
    errors.unitsNeeded = "Units needed must be a whole number from 1 to 20";
  }
  if (!["Critical", "Urgent", "Normal"].includes(body.urgency)) {
    errors.urgency = "Please select urgency";
  }
  if (!body.requiredBy || isNaN(new Date(body.requiredBy))) {
    errors.requiredBy = "Enter a valid required date and time";
  } else if (new Date(body.requiredBy) <= new Date()) {
    errors.requiredBy = "Required date must be in the future";
  }
  if (body.ward && body.ward.length > 50) {
    errors.ward = "Ward must be 50 characters or less";
  }
  if (body.notes && body.notes.length > 300) {
    errors.notes = "Notes must be 300 characters or less";
  }
  return errors;
}

// Anti-misuse: count open Critical requests of a hospital
async function countOpenCritical(hospitalId, excludeRequestId) {
  const filter = { hospital: hospitalId, urgency: "Critical", status: { $in: activeStatuses } };
  if (excludeRequestId) filter._id = { $ne: excludeRequestId };
  return await BloodRequest.countDocuments(filter);
}

// Loads the request and checks that it belongs to the logged-in hospital.
// If something is wrong it sends the error itself and returns null.
async function loadOwnRequest(req, res) {
  const hospital = await Hospital.findOne({ user: req.user._id });
  if (!hospital) {
    res.status(404).json({ message: "Hospital profile not found" });
    return null;
  }
  const request = await BloodRequest.findById(req.params.id);
  if (!request) {
    res.status(404).json({ message: "Blood request not found" });
    return null;
  }
  if (String(request.hospital) !== String(hospital._id)) {
    res.status(403).json({ message: "This is not your request" });
    return null;
  }
  return { request: request, hospital: hospital };
}

// Adds the number of matches per status to every request in a list
async function attachMatchCounts(requests) {
  const ids = requests.map(function (r) { return r._id; });
  const counts = await RequestMatch.aggregate([
    { $match: { request: { $in: ids } } },
    { $group: { _id: { request: "$request", status: "$status" }, count: { $sum: 1 } } },
  ]);

  return requests.map(function (request) {
    const item = request.toObject();
    item.matchCounts = { notified: 0, accepted: 0, declined: 0, no_response: 0, donated: 0 };
    counts.forEach(function (c) {
      if (String(c._id.request) === String(request._id)) {
        item.matchCounts[c._id.status] = c.count;
      }
    });
    return item;
  });
}

// ---------- CREATE REQUEST ----------
// POST /api/requests  (verified hospital only)
async function createRequest(req, res) {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });

    // Anti-misuse rule 4: unverified hospitals cannot create requests
    if (hospital.verificationStatus !== "verified") {
      return res.status(403).json({ message: "Your hospital must be verified by the admin before creating blood requests" });
    }

    const body = req.body;
    const errors = validateRequestFields(body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    const city = await City.findById(body.city);
    if (!city) {
      return res.status(400).json({ message: "Selected city not found", errors: { city: "Selected city not found" } });
    }

    // Anti-misuse rule 1: maximum 3 open Critical requests
    if (body.urgency === "Critical") {
      const criticalCount = await countOpenCritical(hospital._id);
      if (criticalCount >= 3) {
        return res.status(400).json({ message: "You already have 3 open Critical requests. Close or cancel one first." });
      }
    }

    // 1. Save the request
    const request = await BloodRequest.create({
      hospital: hospital._id,
      bloodGroup: body.bloodGroup,
      unitsNeeded: Number(body.unitsNeeded),
      urgency: body.urgency,
      requiredBy: body.requiredBy,
      city: body.city,
      ward: body.ward || "",
      notes: body.notes || "",
    });

    // 2-7. Find donors, create match records and notify them
    const matchedCount = await createMatchesForRequest(request, hospital);

    await createAuditLog(req.user._id, "Blood Request Creation", "BloodRequest", "", request.bloodGroup + " x" + request.unitsNeeded + " (" + request.urgency + ")", req);

    res.status(201).json({
      message: "Blood request created. " + matchedCount + " donor(s) were notified.",
      request: request,
      matchedDonors: matchedCount,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not create blood request" });
  }
}

// Finds the best donors, saves RequestMatch records, sends notifications
async function createMatchesForRequest(request, hospital) {
  // Eligible donors, already sorted by score (see utils/donorMatching.js)
  const matchingDonors = await findMatchingDonors(request);

  // Never create a duplicate match for the same request + donor
  const existing = await RequestMatch.find({ request: request._id }).select("donor");
  const alreadyMatchedIds = existing.map(function (m) { return String(m.donor); });

  const matchRecords = [];
  const notifications = [];
  const donorIds = [];

  for (let i = 0; i < matchingDonors.length; i++) {
    const item = matchingDonors[i];
    if (alreadyMatchedIds.includes(String(item.donor._id))) continue;

    matchRecords.push({ request: request._id, donor: item.donor._id, score: item.score });
    donorIds.push(item.donor._id);
    notifications.push({
      user: item.donor.user._id,
      message: "New " + request.urgency + " blood request: " + request.bloodGroup + " needed at " + hospital.hospitalName + ".",
    });
  }

  if (matchRecords.length > 0) {
    // ordered:false = a duplicate error will not stop the other inserts
    await RequestMatch.insertMany(matchRecords, { ordered: false });
    await Notification.insertMany(notifications);
    await Donor.updateMany({ _id: { $in: donorIds } }, { $inc: { totalNotified: 1 } });
  }
  return matchRecords.length;
}

// ---------- LIST REQUESTS ----------
// GET /api/requests  (hospital = own requests, admin = all requests)
async function getRequests(req, res) {
  try {
    await expireOldRequests();

    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
      filter.hospital = hospital._id;
    }

    if (req.query.status) filter.status = req.query.status;
    if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;
    if (req.query.urgency) filter.urgency = req.query.urgency;
    if (req.query.city) filter.city = req.query.city;

    let sortOrder = { createdAt: -1 };
    if (req.query.sort === "oldest") sortOrder = { createdAt: 1 };
    if (req.query.sort === "requiredBy") sortOrder = { requiredBy: 1 };

    const total = await BloodRequest.countDocuments(filter);
    const requests = await BloodRequest.find(filter)
      .populate("hospital", "hospitalName")
      .populate("city", "cityName")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    const requestsWithCounts = await attachMatchCounts(requests);
    res.json({ requests: requestsWithCounts, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load requests" });
  }
}

// GET /api/requests/public  (NO login needed)
// Only safe fields are returned: no hospital, no ward, no notes, no names, no phones.
async function getPublicRequests(req, res) {
  try {
    await expireOldRequests();

    const filter = { status: { $in: activeStatuses }, requiredBy: { $gt: new Date() } };
    if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;
    if (req.query.city) filter.city = req.query.city;
    if (req.query.urgency) filter.urgency = req.query.urgency;

    const requests = await BloodRequest.find(filter)
      .select("bloodGroup city urgency unitsNeeded unitsFulfilled requiredBy")
      .populate("city", "cityName")
      .sort({ requiredBy: 1 })
      .limit(100);

    // Critical first, then Urgent, then Normal
    const urgencyOrder = { Critical: 1, Urgent: 2, Normal: 3 };
    requests.sort(function (a, b) {
      return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
    });

    res.json({ requests: requests });
  } catch (error) {
    res.status(500).json({ message: "Could not load emergency requests" });
  }
}

// GET /api/requests/:id
async function getRequestById(req, res) {
  try {
    await expireOldRequests();

    const request = await BloodRequest.findById(req.params.id)
      .populate("hospital", "hospitalName user phone")
      .populate("city", "cityName");
    if (!request) return res.status(404).json({ message: "Blood request not found" });

    // Who may see it? admin, the owner hospital, or a donor who was matched
    if (req.user.role === "hospital") {
      if (String(request.hospital.user) !== String(req.user._id)) {
        return res.status(403).json({ message: "Not allowed" });
      }
    }
    if (req.user.role === "donor") {
      const donor = await Donor.findOne({ user: req.user._id });
      const match = donor ? await RequestMatch.findOne({ request: request._id, donor: donor._id }) : null;
      if (!match) return res.status(403).json({ message: "Not allowed" });
    }

    const result = request.toObject();
    // Hospital phone is not needed by donors
    if (req.user.role === "donor") delete result.hospital.phone;
    res.json({ request: result });
  } catch (error) {
    res.status(400).json({ message: "Invalid request id" });
  }
}

// ---------- EDIT / CANCEL / CLOSE / DELETE ----------
// PUT /api/requests/:id  (owner hospital)
async function updateRequest(req, res) {
  try {
    const loaded = await loadOwnRequest(req, res);
    if (!loaded) return;
    const request = loaded.request;

    if (!activeStatuses.includes(request.status)) {
      return res.status(400).json({ message: "Only Open or Partially Fulfilled requests can be edited" });
    }

    const body = req.body;
    const errors = validateEditableFields(body);
    const newUnits = Number(body.unitsNeeded);

    // Cannot reduce units below the number of donors who already accepted
    if (!errors.unitsNeeded && newUnits < request.unitsAllocated) {
      errors.unitsNeeded = request.unitsAllocated + " donor(s) already accepted, so units cannot be less than that";
    }
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    // Changing to Critical must also respect the maximum of 3
    if (body.urgency === "Critical" && request.urgency !== "Critical") {
      const criticalCount = await countOpenCritical(request.hospital, request._id);
      if (criticalCount >= 3) {
        return res.status(400).json({ message: "You already have 3 open Critical requests" });
      }
    }

    const oldValue = request.unitsNeeded + " units, " + request.urgency;

    request.unitsNeeded = newUnits;
    request.urgency = body.urgency;
    request.requiredBy = body.requiredBy;
    request.ward = body.ward || "";
    request.notes = body.notes || "";

    // If the new unit count equals what is already donated, the request is done
    if (request.unitsFulfilled >= request.unitsNeeded) {
      request.status = "Fulfilled";
    }
    await request.save();

    await createAuditLog(req.user._id, "Request Updated", "BloodRequest", oldValue, request.unitsNeeded + " units, " + request.urgency, req);
    res.json({ message: "Blood request updated", request: request });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not update request" });
  }
}

// PUT /api/requests/:id/cancel  (owner hospital)
async function cancelRequest(req, res) {
  try {
    const loaded = await loadOwnRequest(req, res);
    if (!loaded) return;
    const request = loaded.request;
    const hospital = loaded.hospital;

    if (!activeStatuses.includes(request.status)) {
      return res.status(400).json({ message: "Only Open or Partially Fulfilled requests can be cancelled" });
    }

    const oldStatus = request.status;
    request.status = "Cancelled";
    await request.save();

    // Tell the donors who were notified or had accepted
    const matches = await RequestMatch.find({ request: request._id, status: { $in: ["notified", "accepted"] } }).populate("donor", "user");
    const notifications = matches.map(function (m) {
      return { user: m.donor.user, message: "The " + request.bloodGroup + " blood request from " + hospital.hospitalName + " was cancelled." };
    });
    if (notifications.length > 0) await Notification.insertMany(notifications);

    // Donors who never answered are marked "No Response"
    await RequestMatch.updateMany({ request: request._id, status: "notified" }, { status: "no_response" });

    // Anti-misuse rule 2: every cancellation lowers the trust score by 5 (minimum 0)
    hospital.cancellationCount = hospital.cancellationCount + 1;
    hospital.trustScore = Math.max(0, hospital.trustScore - 5);
    await hospital.save();

    await createAuditLog(req.user._id, "Request Status Change", "BloodRequest", oldStatus, "Cancelled", req);
    res.json({ message: "Blood request cancelled", request: request, trustScore: hospital.trustScore });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not cancel request" });
  }
}

// PUT /api/requests/:id/close  (owner hospital)
// Used when some blood was received but the hospital does not need more.
async function closeRequest(req, res) {
  try {
    const loaded = await loadOwnRequest(req, res);
    if (!loaded) return;
    const request = loaded.request;

    if (request.unitsFulfilled < 1) {
      return res.status(400).json({ message: "No donation has been completed yet. Use Cancel instead." });
    }
    if (!activeStatuses.includes(request.status)) {
      return res.status(400).json({ message: "This request is already closed" });
    }

    const oldStatus = request.status;
    request.unitsNeeded = request.unitsFulfilled; // we do not need more units
    request.status = "Fulfilled";
    await request.save();

    // Donors who did not donate are released
    const waiting = await RequestMatch.find({ request: request._id, status: { $in: ["notified", "accepted"] } }).populate("donor", "user");
    const notifications = waiting.map(function (m) {
      return { user: m.donor.user, message: "The " + request.bloodGroup + " blood request has been closed. Thank you for your willingness to help." };
    });
    if (notifications.length > 0) await Notification.insertMany(notifications);
    await RequestMatch.updateMany({ request: request._id, status: { $in: ["notified", "accepted"] } }, { status: "no_response" });

    await createAuditLog(req.user._id, "Request Status Change", "BloodRequest", oldStatus, "Fulfilled (closed)", req);
    res.json({ message: "Request closed", request: request });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not close request" });
  }
}

// DELETE /api/requests/:id  (owner hospital or admin)
// Only Cancelled or Expired requests without donations can be deleted.
async function deleteRequest(req, res) {
  try {
    let request;
    if (req.user.role === "admin") {
      request = await BloodRequest.findById(req.params.id);
      if (!request) return res.status(404).json({ message: "Blood request not found" });
    } else {
      const loaded = await loadOwnRequest(req, res);
      if (!loaded) return;
      request = loaded.request;
    }

    if (!["Cancelled", "Expired"].includes(request.status)) {
      return res.status(400).json({ message: "Only Cancelled or Expired requests can be deleted" });
    }
    const donationCount = await Donation.countDocuments({ request: request._id });
    if (donationCount > 0) {
      return res.status(400).json({ message: "This request has donation records and cannot be deleted" });
    }

    await RequestMatch.deleteMany({ request: request._id });
    await BloodRequest.findByIdAndDelete(request._id);
    await createAuditLog(req.user._id, "Request Deleted", "BloodRequest", request.status, "", req);
    res.json({ message: "Blood request deleted" });
  } catch (error) {
    res.status(400).json({ message: "Could not delete request" });
  }
}

// ---------- MATCHED DONORS (hospital view) ----------
// GET /api/requests/:id/matches
async function getMatches(req, res) {
  try {
    await expireOldRequests();

    const request = await BloodRequest.findById(req.params.id).populate("hospital", "user");
    if (!request) return res.status(404).json({ message: "Blood request not found" });

    if (req.user.role === "hospital" && String(request.hospital.user) !== String(req.user._id)) {
      return res.status(403).json({ message: "This is not your request" });
    }

    const matches = await RequestMatch.find({ request: request._id })
      .populate({
        path: "donor",
        populate: [
          { path: "user", select: "name" },
          { path: "city", select: "cityName" },
        ],
      })
      .sort({ score: -1 });

    const result = matches.map(function (match) {
      const donor = match.donor;
      // Phone is revealed ONLY after the donor accepted (or donated)
      const phoneRevealed = match.status === "accepted" || match.status === "donated";

      return {
        matchId: match._id,
        donorName: donor.user.name,
        bloodGroup: donor.bloodGroup,
        city: donor.city.cityName,
        compatibility: donor.bloodGroup === request.bloodGroup ? "Exact Match" : "Compatible",
        score: match.score,
        status: match.status,
        declineReason: match.declineReason,
        respondedAt: match.respondedAt,
        phoneRevealed: phoneRevealed,
        phone: phoneRevealed ? donor.phone : maskPhone(donor.phone),
      };
    });

    res.json({ request: request, matches: result });
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: "Could not load matched donors" });
  }
}

// ---------- DONOR: MY MATCHED REQUESTS ----------
// GET /api/requests/my-matches  (donor)
async function getMyMatches(req, res) {
  try {
    await expireOldRequests();

    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    const filter = { donor: donor._id };
    if (req.query.status) filter.status = req.query.status;

    const matches = await RequestMatch.find(filter)
      .populate({
        path: "request",
        populate: [
          { path: "hospital", select: "hospitalName" },
          { path: "city", select: "cityName" },
        ],
      })
      .sort({ createdAt: -1 });

    const result = [];
    matches.forEach(function (match) {
      if (!match.request) return; // request was deleted
      const request = match.request;
      const stillActive = activeStatuses.includes(request.status) && new Date(request.requiredBy) > new Date();

      result.push({
        matchId: match._id,
        requestId: request._id,
        status: match.status,
        declineReason: match.declineReason,
        canRespond: match.status === "notified" && stillActive,
        request: {
          bloodGroup: request.bloodGroup,
          unitsNeeded: request.unitsNeeded,
          urgency: request.urgency,
          requiredBy: request.requiredBy,
          status: request.status,
          ward: request.ward,
          notes: request.notes,
          hospitalName: request.hospital ? request.hospital.hospitalName : "",
          city: request.city ? request.city.cityName : "",
        },
      });
    });

    res.json({ matches: result });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load your requests" });
  }
}

// ---------- DONOR: ACCEPT ----------
// PUT /api/requests/:id/accept
// IMPORTANT: this is where over-allocation is prevented (see comments).
async function acceptRequest(req, res) {
  try {
    const donor = await Donor.findOne({ user: req.user._id }).populate("user", "status");
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    const request = await BloodRequest.findById(req.params.id).populate("hospital", "user hospitalName");
    if (!request) return res.status(404).json({ message: "Blood request not found" });

    // The donor must have been matched to this request
    const match = await RequestMatch.findOne({ request: request._id, donor: donor._id });
    if (!match) return res.status(403).json({ message: "You were not matched to this request" });
    if (match.status !== "notified") {
      return res.status(400).json({ message: "You have already responded to this request" });
    }

    // Check donor is still eligible right now
    const cooldownDays = await getCooldownDays();
    const eligibility = checkDonorEligibility(donor, cooldownDays);
    if (!eligibility.eligible) {
      return res.status(400).json({ message: "You are not eligible to donate: " + eligibility.reasons.join(", ") });
    }

    // STEP 1 (atomic): change match from "notified" to "accepted".
    // If two clicks arrive together, only ONE of them can succeed.
    const acceptedMatch = await RequestMatch.findOneAndUpdate(
      { _id: match._id, status: "notified" },
      { status: "accepted", respondedAt: new Date() },
      { new: true }
    );
    if (!acceptedMatch) {
      return res.status(400).json({ message: "You have already responded to this request" });
    }

    // STEP 2 (atomic): add 1 to unitsAllocated ONLY IF units are still free.
    // The condition and the update happen in one single database operation,
    // so two donors accepting at the same time can never exceed unitsNeeded.
    const updatedRequest = await BloodRequest.findOneAndUpdate(
      {
        _id: request._id,
        status: { $in: activeStatuses },
        requiredBy: { $gt: new Date() },
        $expr: { $lt: ["$unitsAllocated", "$unitsNeeded"] },
      },
      { $inc: { unitsAllocated: 1 } },
      { new: true }
    );

    if (!updatedRequest) {
      // Request is full / closed. Undo the acceptance.
      await RequestMatch.findByIdAndUpdate(match._id, { status: "no_response", respondedAt: null });
      return res.status(400).json({ message: "Sorry, this request no longer needs donors" });
    }

    // Donor responded, so the response rate goes up
    await Donor.findByIdAndUpdate(donor._id, { $inc: { totalResponded: 1 } });

    // Tell the hospital, and log the acceptance + the phone number reveal
    await createNotification(request.hospital.user, req.user.name + " accepted your " + request.bloodGroup + " blood request.");
    await createAuditLog(req.user._id, "Donor Acceptance", "RequestMatch", "notified", "accepted", req);
    await createAuditLog(req.user._id, "Donor Contact Revealed", "RequestMatch", "masked", "revealed to hospital", req);

    res.json({ message: "Thank you! You accepted the request. The hospital can now contact you." });
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: "Could not accept request" });
  }
}

// ---------- DONOR: DECLINE ----------
// PUT /api/requests/:id/decline   body: { reason } (optional)
async function declineRequest(req, res) {
  try {
    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    const request = await BloodRequest.findById(req.params.id).populate("hospital", "user");
    if (!request) return res.status(404).json({ message: "Blood request not found" });

    let reason = req.body.reason ? String(req.body.reason).trim() : "";
    if (reason.length > 200) {
      return res.status(400).json({ message: "Reason must be 200 characters or less" });
    }

    // Atomic: only a "notified" match can be declined
    const declined = await RequestMatch.findOneAndUpdate(
      { request: request._id, donor: donor._id, status: "notified" },
      { status: "declined", declineReason: reason, respondedAt: new Date() },
      { new: true }
    );
    if (!declined) {
      return res.status(400).json({ message: "You cannot decline this request (already answered or not matched)" });
    }

    await Donor.findByIdAndUpdate(donor._id, { $inc: { totalResponded: 1 } });
    await createNotification(request.hospital.user, req.user.name + " declined your " + request.bloodGroup + " blood request.");
    await createAuditLog(req.user._id, "Donor Decline", "RequestMatch", "notified", "declined", req);

    res.json({ message: "You declined the request" });
  } catch (error) {
    console.log(error);
    res.status(400).json({ message: "Could not decline request" });
  }
}

module.exports = {
  createRequest, getRequests, getPublicRequests, getRequestById,
  updateRequest, cancelRequest, closeRequest, deleteRequest,
  getMatches, getMyMatches, acceptRequest, declineRequest,
};
