const express = require("express");
const router = express.Router();

const controller = require("../controllers/cityController");
const { protect } = require("../middleware/authMiddleware");
const { allowRoles } = require("../middleware/roleMiddleware");

router.get("/", controller.getCities); // public
router.post("/", protect, allowRoles("admin"), controller.addCity);
router.put("/:id", protect, allowRoles("admin"), controller.updateCity);
router.delete("/:id", protect, allowRoles("admin"), controller.deleteCity);

module.exports = router;
