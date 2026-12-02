const express = require("express");
const router = express.Router();

const controller = require("../controllers/requestController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");

// Fixed paths first ("/public" and "/my-matches" must come BEFORE "/:id")
router.get("/public", controller.getPublicRequests); // no login
router.get("/my-matches", protect, allowRoles("donor"), controller.getMyMatches);

router.post("/", protect, allowRoles("hospital"), controller.createRequest);
router.get("/", protect, allowRoles("hospital", "admin"), controller.getRequests);
router.get("/:id", protect, allowRoles("hospital", "admin", "donor"), controller.getRequestById);
router.put("/:id", protect, allowRoles("hospital"), controller.updateRequest);
router.delete("/:id", protect, allowRoles("hospital", "admin"), controller.deleteRequest);
router.put("/:id/cancel", protect, allowRoles("hospital"), controller.cancelRequest);
router.put("/:id/close", protect, allowRoles("hospital"), controller.closeRequest);
router.get("/:id/matches", protect, allowRoles("hospital", "admin"), controller.getMatches);
router.put("/:id/accept", protect, allowRoles("donor"), controller.acceptRequest);
router.put("/:id/decline", protect, allowRoles("donor"), controller.declineRequest);

module.exports = router;
