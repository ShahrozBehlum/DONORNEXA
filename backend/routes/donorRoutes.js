const express = require("express");
const router = express.Router();

const controller = require("../controllers/donorController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");
const { handleUpload } = require("../middleware/uploadMiddleware");

// "/me/dashboard" must come BEFORE "/:id", otherwise "me" is read as an id
router.get("/me/dashboard", protect, allowRoles("donor"), controller.getMyDashboard);

router.get("/", protect, allowRoles("admin"), controller.getDonors);
router.get("/:id", protect, allowRoles("donor", "admin"), controller.getDonorById);
router.put("/:id", protect, allowRoles("donor", "admin"), handleUpload, controller.updateDonor);
router.delete("/:id", protect, allowRoles("admin"), controller.deleteDonor);
router.put("/:id/availability", protect, allowRoles("donor", "admin"), controller.updateAvailability);
router.get("/:id/history", protect, allowRoles("donor", "admin"), controller.getDonorHistory);

module.exports = router;
