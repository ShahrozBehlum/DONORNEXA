// Protects routes: the user must send a valid JWT token
const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function protect(req, res, next) {
  try {
    // Token is sent in the header:  Authorization: Bearer <token>
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not logged in. Please login first." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get the user from the database (without the password)
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // Blocked users cannot use any protected functionality
    if (user.status === "blocked") {
      return res.status(403).json({ message: "Your account has been blocked by the admin" });
    }

    req.user = user; // available in the next functions
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token. Please login again." });
  }
}

module.exports = { protect };
