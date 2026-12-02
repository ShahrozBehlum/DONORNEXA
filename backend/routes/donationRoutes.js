const express = require("express");
const router = express.Router();

const controller = require("../controllers/donationController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");

router.post("/", protect, allowRoles("hospital"), controller.completeDonation);
router.get("/", protect, allowRoles("hospital", "admin", "donor"), controller.getDonations);
router.get("/:id", protect, allowRoles("hospital", "admin", "donor"), controller.getDonationById);

module.exports = router;
