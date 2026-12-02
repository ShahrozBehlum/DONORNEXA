// Request auto-expiry. No cron jobs: this function is called
//   1) when the server starts, and
//   2) whenever requests/matches are fetched.
// It finds active requests whose required-by time has passed.
const BloodRequest = require("../models/BloodRequest");
const RequestMatch = require("../models/RequestMatch");
const createAuditLog = require("./auditLog");
const createNotification = require("./notify");

async function expireOldRequests() {
  try {
    const now = new Date();

    const oldRequests = await BloodRequest.find({
      status: { $in: ["Open", "Partially Fulfilled"] },
      requiredBy: { $lt: now },
    }).populate("hospital", "user");

    for (let i = 0; i < oldRequests.length; i++) {
      const request = oldRequests[i];
      const oldStatus = request.status;

      // 1. Mark the request as Expired
      request.status = "Expired";
      await request.save();

      // 2. Donors who never answered become "No Response"
      await RequestMatch.updateMany(
        { request: request._id, status: "notified" },
        { status: "no_response" }
      );

      // 3. Write the audit log and tell the hospital
      await createAuditLog(null, "Request Expired", "BloodRequest", oldStatus, "Expired", null);
      if (request.hospital) {
        await createNotification(
          request.hospital.user,
          "Your " + request.bloodGroup + " blood request has expired."
        );
      }
    }
  } catch (error) {
    console.log("Expiry check error: " + error.message);
  }
}

module.exports = expireOldRequests;
