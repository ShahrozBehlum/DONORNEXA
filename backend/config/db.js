// Connects our app to MongoDB using Mongoose
const mongoose = require("mongoose");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully");
  } catch (error) {
    // If the database is not running, there is no point in starting the server
    console.log("MongoDB connection failed: " + error.message);
    process.exit(1);
  }
}

module.exports = connectDB;
