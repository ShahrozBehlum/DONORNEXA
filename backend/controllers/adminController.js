// Admin APIs: dashboard, users, blocking, audit logs, reports, settings
const User = require("../models/User");
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const BloodRequest = require("../models/BloodRequest");
const BloodInventory = require("../models/BloodInventory");
const Donation = require("../models/Donation");
const AuditLog = require("../models/AuditLog");
const Notification = require("../models/Notification");
const ContactMessage = require("../models/ContactMessage");
const Setting = require("../models/Setting");

const createAuditLog = require("../utils/auditLog");
const expireOldRequests = require("../utils/requestExpiry");
const { getCooldownDays } = require("../utils/donorEligibility");
const { getPagination, escapeRegex } = require("../utils/pagination");
const { bloodGroups } = require("../utils/validators");
const { getLastWeeks, toCountMap, buildCsv } = require("../utils/reportHelpers");

// ---------- DASHBOARD ----------
// GET /api/admin/dashboard   (uses MongoDB aggregation with $group)
async function getDashboard(req, res) {
  try {
    await expireOldRequests();

    // GROUP BY role / verificationStatus / status
    const userRows = await User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]);
    const hospitalRows = await Hospital.aggregate([{ $group: { _id: "$verificationStatus", count: { $sum: 1 } } }]);
    const requestRows = await BloodRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);

    const usersByRole = toCountMap(userRows);
    const hospitalsByStatus = toCountMap(hospitalRows);
    const requestsByStatus = toCountMap(requestRows);

    const totalUsers = userRows.reduce(function (sum, row) { return sum + row.count; }, 0);
    const totalRequests = requestRows.reduce(function (sum, row) { return sum + row.count; }, 0);
    const completedDonations = await Donation.countDocuments();

    res.json({
      totalUsers: totalUsers,
      totalDonors: usersByRole.donor || 0,
      totalHospitals: usersByRole.hospital || 0,
      verifiedHospitals: hospitalsByStatus.verified || 0,
      pendingHospitals: hospitalsByStatus.pending || 0,
      rejectedHospitals: hospitalsByStatus.rejected || 0,
      totalRequests: totalRequests,
      activeRequests: (requestsByStatus["Open"] || 0) + (requestsByStatus["Partially Fulfilled"] || 0),
      completedDonations: completedDonations,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load dashboard" });
  }
}

// ---------- USERS ----------
// GET /api/admin/users   ?search= &role= &status= &sort= &page= &limit=
async function getUsers(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.role) filter.role = req.query.role;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const regex = new RegExp(escapeRegex(req.query.search), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    let sortOrder = { createdAt: -1 };
    if (req.query.sort === "oldest") sortOrder = { createdAt: 1 };
    if (req.query.sort === "name") sortOrder = { name: 1 };

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select("-password") // never send password hashes
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    res.json({ users: users, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load users" });
  }
}

// Shared code for block and unblock
async function changeUserStatus(req, res, newStatus) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.role === "admin") {
      return res.status(400).json({ message: "Admin accounts cannot be blocked" });
    }
    if (user.status === newStatus) {
      return res.status(400).json({ message: "User is already " + newStatus });
    }

    const oldStatus = user.status;
    user.status = newStatus;
    await user.save();

    const action = newStatus === "blocked" ? "User Blocking" : "User Unblocking";
    await createAuditLog(req.user._id, action, "User", oldStatus, newStatus, req);

    res.json({ message: "User is now " + newStatus, user: { _id: user._id, name: user.name, status: user.status } });
  } catch (error) {
    res.status(400).json({ message: "Invalid user id" });
  }
}

// PUT /api/admin/users/:id/block
function blockUser(req, res) {
  return changeUserStatus(req, res, "blocked");
}

// PUT /api/admin/users/:id/unblock
function unblockUser(req, res) {
  return changeUserStatus(req, res, "active");
}

// ---------- AUDIT LOGS ----------
// GET /api/admin/audit-logs   ?search= &from= &to= &page=
async function getAuditLogs(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};

    if (req.query.search) {
      const regex = new RegExp(escapeRegex(req.query.search), "i");
      filter.$or = [{ action: regex }, { entity: regex }];
    }
    // Date range filter
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) {
        const endOfDay = new Date(req.query.to);
        endOfDay.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endOfDay;
      }
    }

    const sortOrder = req.query.sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

    const total = await AuditLog.countDocuments(filter);
    const logs = await AuditLog.find(filter)
      .populate("user", "name email role")
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    res.json({ logs: logs, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load audit logs" });
  }
}

// ---------- REPORTS ----------
// Collects all report numbers (used by the JSON report and the CSV export)
async function collectReportData() {
  await expireOldRequests();

  // 1. Requests per week (last 8 weeks)
  const weeks = getLastWeeks(8);
  const weekRows = await BloodRequest.aggregate([
    { $match: { createdAt: { $gte: new Date(weeks[0] + "T00:00:00Z") } } },
    {
      $group: {
        // Group by the Monday of the ISO week the request was created in
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            date: { $dateFromParts: { isoWeekYear: { $isoWeekYear: "$createdAt" }, isoWeek: { $isoWeek: "$createdAt" } } },
          },
        },
        count: { $sum: 1 },
      },
    },
  ]);
  const weekCounts = toCountMap(weekRows);
  const requestsPerWeek = weeks.map(function (weekStart) {
    return { weekStart: weekStart, requests: weekCounts[weekStart] || 0 };
  });

  // 2. Blood group demand (units requested, cancelled requests excluded)
  const demandRows = await BloodRequest.aggregate([
    { $match: { status: { $ne: "Cancelled" } } },
    { $group: { _id: "$bloodGroup", total: { $sum: "$unitsNeeded" } } },
  ]);
  // 3. Blood group supply (units donated) and current stock in hospitals
  const supplyRows = await Donation.aggregate([{ $group: { _id: "$bloodGroup", total: { $sum: "$units" } } }]);
  const stockRows = await BloodInventory.aggregate([{ $group: { _id: "$bloodGroup", total: { $sum: "$unitsAvailable" } } }]);

  const demandMap = {};
  const supplyMap = {};
  const stockMap = {};
  demandRows.forEach(function (row) { demandMap[row._id] = row.total; });
  supplyRows.forEach(function (row) { supplyMap[row._id] = row.total; });
  stockRows.forEach(function (row) { stockMap[row._id] = row.total; });

  const bloodGroupData = bloodGroups.map(function (group) {
    return {
      bloodGroup: group,
      demand: demandMap[group] || 0,
      supply: supplyMap[group] || 0,
      inStock: stockMap[group] || 0,
    };
  });

  // 4. Fulfilment rate
  const totalsRows = await BloodRequest.aggregate([
    { $match: { status: { $ne: "Cancelled" } } },
    {
      $group: {
        _id: null,
        requests: { $sum: 1 },
        fulfilledRequests: { $sum: { $cond: [{ $eq: ["$status", "Fulfilled"] }, 1, 0] } },
        unitsNeeded: { $sum: "$unitsNeeded" },
        unitsFulfilled: { $sum: "$unitsFulfilled" },
      },
    },
  ]);
  const totals = totalsRows[0] || { requests: 0, fulfilledRequests: 0, unitsNeeded: 0, unitsFulfilled: 0 };

  const requestFulfilmentRate = totals.requests > 0 ? Math.round((totals.fulfilledRequests / totals.requests) * 100) : 0;
  const unitsFulfilmentRate = totals.unitsNeeded > 0 ? Math.round((totals.unitsFulfilled / totals.unitsNeeded) * 100) : 0;

  const statusRows = await BloodRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);

  return {
    requestsPerWeek: requestsPerWeek,
    bloodGroupData: bloodGroupData,
    fulfilment: {
      requests: totals.requests,
      fulfilledRequests: totals.fulfilledRequests,
      requestFulfilmentRate: requestFulfilmentRate,
      unitsNeeded: totals.unitsNeeded,
      unitsFulfilled: totals.unitsFulfilled,
      unitsFulfilmentRate: unitsFulfilmentRate,
    },
    requestsByStatus: toCountMap(statusRows),
  };
}

// GET /api/admin/reports
async function getReports(req, res) {
  try {
    const data = await collectReportData();
    res.json(data);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not load reports" });
  }
}

// GET /api/admin/reports/export  -> downloads a CSV file
async function exportReports(req, res) {
  try {
    const data = await collectReportData();

    const csv = buildCsv([
      {
        title: "Requests Per Week",
        headers: ["Week Starting", "Requests"],
        rows: data.requestsPerWeek.map(function (w) { return [w.weekStart, w.requests]; }),
      },
      {
        title: "Blood Group Demand and Supply",
        headers: ["Blood Group", "Units Requested", "Units Donated", "Units In Stock"],
        rows: data.bloodGroupData.map(function (b) { return [b.bloodGroup, b.demand, b.supply, b.inStock]; }),
      },
      {
        title: "Fulfilment Rate",
        headers: ["Measure", "Value"],
        rows: [
          ["Requests (not cancelled)", data.fulfilment.requests],
          ["Fulfilled requests", data.fulfilment.fulfilledRequests],
          ["Request fulfilment rate (%)", data.fulfilment.requestFulfilmentRate],
          ["Units needed", data.fulfilment.unitsNeeded],
          ["Units fulfilled", data.fulfilment.unitsFulfilled],
          ["Units fulfilment rate (%)", data.fulfilment.unitsFulfilmentRate],
        ],
      },
    ]);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=donornexa-report.csv");
    res.send(csv);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not export report" });
  }
}

// ---------- SETTINGS (cool-down days) ----------
// GET /api/admin/settings
async function getSettings(req, res) {
  try {
    const cooldownDays = await getCooldownDays();
    res.json({ cooldownDays: cooldownDays });
  } catch (error) {
    res.status(500).json({ message: "Could not load settings" });
  }
}

// PUT /api/admin/settings   body: { cooldownDays }
async function updateSettings(req, res) {
  try {
    const days = Number(req.body.cooldownDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      return res.status(400).json({ message: "Cool-down must be a whole number from 1 to 365", errors: { cooldownDays: "Enter a number from 1 to 365" } });
    }

    let setting = await Setting.findOne();
    if (!setting) setting = new Setting();

    const oldDays = setting.cooldownDays;
    setting.cooldownDays = days;
    await setting.save();

    await createAuditLog(req.user._id, "Settings Updated", "Setting", "cooldown " + oldDays + " days", "cooldown " + days + " days", req);
    res.json({ message: "Cool-down updated to " + days + " days", cooldownDays: days });
  } catch (error) {
    res.status(500).json({ message: "Could not update settings" });
  }
}

// ---------- ALL NOTIFICATIONS / CONTACT MESSAGES ----------
// GET /api/admin/notifications   (all notifications in the system)
async function getAllNotifications(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const total = await Notification.countDocuments();
    const notifications = await Notification.find()
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.json({ notifications: notifications, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    res.status(500).json({ message: "Could not load notifications" });
  }
}

// GET /api/admin/contact-messages
async function getContactMessages(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const total = await ContactMessage.countDocuments();
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).skip(skip).limit(limit);
    res.json({ messages: messages, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    res.status(500).json({ message: "Could not load messages" });
  }
}

module.exports = {
  getDashboard, getUsers, blockUser, unblockUser, getAuditLogs,
  getReports, exportReports, getSettings, updateSettings,
  getAllNotifications, getContactMessages,
};
