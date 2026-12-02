const express = require("express");
const router = express.Router();

const { register, login, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { handleUpload } = require("../middleware/uploadMiddleware");

// handleUpload reads the form data and files before register runs
router.post("/register", handleUpload, register);
router.post("/login", login);
router.get("/me", protect, getMe);

module.exports = router;
