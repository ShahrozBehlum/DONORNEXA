// One reusable function to write an audit log record.
// Example: await createAuditLog(req.user._id, "Hospital Verified", "Hospital", "pending", "verified", req);
const AuditLog = require("../models/AuditLog");

async function createAuditLog(userId, action, entity, oldValue, newValue, req) {
  try {
    await AuditLog.create({
      user: userId,
      action: action,
      entity: entity || "",
      oldValue: oldValue ? String(oldValue) : "",
      newValue: newValue ? String(newValue) : "",
      ipAddress: req ? req.ip : "",
    });
  } catch (error) {
    // A logging problem must never stop the real action
    console.log("Audit log error: " + error.message);
  }
}

module.exports = createAuditLog;
