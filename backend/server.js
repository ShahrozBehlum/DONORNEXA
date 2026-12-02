// Main entry file of the DonorNexa backend
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const connectDB = require("./config/db");
const expireOldRequests = require("./utils/requestExpiry");

const app = express();

// ----- Middleware -----
// Only allow our React app to call this API
app.use(cors({ origin: process.env.CLIENT_URL }));
// Read JSON data sent in request body
app.use(express.json());

// Profile photos are public. Licence documents are NOT served publicly
// (only the admin can open them through a protected route, added in Step 12).
app.use("/uploads/photos", express.static(path.join(__dirname, "uploads", "photos")));

// ----- Routes -----
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/donors", require("./routes/donorRoutes"));
app.use("/api/hospitals", require("./routes/hospitalRoutes"));
app.use("/api/cities", require("./routes/cityRoutes"));
app.use("/api/requests", require("./routes/requestRoutes"));
app.use("/api/donations", require("./routes/donationRoutes"));
app.use("/api/inventory", require("./routes/inventoryRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/public", require("./routes/publicRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

// Simple test route
app.get("/api/health", function (req, res) {
  res.json({ message: "DonorNexa API is running" });
});

// ----- 404 handler (route not found) -----
app.use(function (req, res) {
  res.status(404).json({ message: "Route not found" });
});

// ----- General error handler -----
app.use(function (err, req, res, next) {
  console.log(err);
  res.status(500).json({ message: "Something went wrong on the server" });
});

// Connect to the database first, then start the server
const PORT = process.env.PORT || 5000;
connectDB().then(async function () {
  // Mark old requests as Expired when the server starts
  await expireOldRequests();

  app.listen(PORT, function () {
    console.log("Server running on port " + PORT);
  });
});
