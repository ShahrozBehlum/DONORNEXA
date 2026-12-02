const express = require("express");
const router = express.Router();

const controller = require("../controllers/hospitalController");
const { registerHospital } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");
const { handleUpload } = require("../middleware/uploadMiddleware");

// Public: hospital registration (same function used by /api/auth/register)
router.post("/register", handleUpload, registerHospital);

// "/me" must come BEFORE "/:id"
router.get("/me/dashboard", protect, allowRoles("hospital"), controller.getMyDashboard);
router.get("/me", protect, allowRoles("hospital"), controller.getMyHospital);

router.get("/", protect, allowRoles("admin"), controller.getHospitals);
router.get("/:id", protect, allowRoles("hospital", "admin"), controller.getHospitalById);
router.put("/:id", protect, allowRoles("hospital", "admin"), controller.updateHospital);
router.put("/:id/verify", protect, allowRoles("admin"), controller.verifyHospital);
router.put("/:id/reject", protect, allowRoles("admin"), controller.rejectHospital);
router.get("/:id/licence", protect, allowRoles("admin"), controller.getLicenceFile);

module.exports = router;
