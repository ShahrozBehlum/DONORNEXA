const express = require("express");
const router = express.Router();

const controller = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

// All notification routes need login
router.get("/", protect, controller.getNotifications);
router.put("/read-all", protect, controller.markAllAsRead); // before "/:id/read"
router.put("/:id/read", protect, controller.markAsRead);
router.delete("/:id", protect, controller.deleteNotification);

module.exports = router;
