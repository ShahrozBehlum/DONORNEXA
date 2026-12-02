// One simple function to create a notification for a user
const Notification = require("../models/Notification");

async function createNotification(userId, message) {
  try {
    await Notification.create({ user: userId, message: message });
  } catch (error) {
    console.log("Notification error: " + error.message);
  }
}

module.exports = createNotification;
