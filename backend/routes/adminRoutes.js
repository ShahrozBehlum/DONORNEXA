const express = require("express");
const router = express.Router();

const admin = require("../controllers/adminController");
const donorController = require("../controllers/donorController");
const hospitalController = require("../controllers/hospitalController");
const requestController = require("../controllers/requestController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");

// Every route in this file needs a logged-in ADMIN
router.use(protect, allowRoles("admin"));

router.get("/dashboard", admin.getDashboard);

router.get("/users", admin.getUsers);
router.put("/users/:id/block", admin.blockUser);
router.put("/users/:id/unblock", admin.unblockUser);

// These reuse the same functions as the normal routes (admin sees everything)
router.get("/donors", donorController.getDonors);
router.get("/hospitals", hospitalController.getHospitals);
router.get("/requests", requestController.getRequests);

router.get("/audit-logs", admin.getAuditLogs);

router.get("/reports", admin.getReports);
router.get("/reports/export", admin.exportReports);

router.get("/settings", admin.getSettings);
router.put("/settings", admin.updateSettings);

router.get("/notifications", admin.getAllNotifications);
router.get("/contact-messages", admin.getContactMessages);

module.exports = router;
