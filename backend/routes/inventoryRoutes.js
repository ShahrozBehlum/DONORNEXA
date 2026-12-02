const express = require("express");
const router = express.Router();

const controller = require("../controllers/inventoryController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");

router.get("/", protect, allowRoles("hospital", "admin"), controller.getInventory);
router.post("/", protect, allowRoles("hospital", "admin"), controller.addInventory);
router.put("/:id", protect, allowRoles("hospital", "admin"), controller.updateInventory);
router.delete("/:id", protect, allowRoles("hospital", "admin"), controller.deleteInventory);

module.exports = router;
