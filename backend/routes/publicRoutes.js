const express = require("express");
const router = express.Router();
const controller = require("../controllers/publicController");

router.get("/stats", controller.getStats);
router.post("/contact", controller.submitContact);

module.exports = router;
