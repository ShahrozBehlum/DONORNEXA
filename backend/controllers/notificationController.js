// Notification APIs. Every user can only see and change their OWN notifications.
const Notification = require("../models/Notification");
const { getPagination } = require("../utils/pagination");

// GET /api/notifications
async function getNotifications(req, res) {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { user: req.user._id };
    if (req.query.unread === "true") filter.isRead = false;

    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });
    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);

    res.json({ notifications: notifications, unreadCount: unreadCount, page: page, totalPages: Math.ceil(total / limit), total: total });
  } catch (error) {
    res.status(500).json({ message: "Could not load notifications" });
  }
}

// PUT /api/notifications/read-all
async function markAllAsRead(req, res) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Could not update notifications" });
  }
}

// PUT /api/notifications/:id/read
async function markAsRead(req, res) {
  try {
    // The "user" condition makes sure nobody can touch another user's notification
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    res.json({ message: "Marked as read", notification: notification });
  } catch (error) {
    res.status(400).json({ message: "Invalid notification id" });
  }
}

// DELETE /api/notifications/:id
async function deleteNotification(req, res) {
  try {
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    res.json({ message: "Notification deleted" });
  } catch (error) {
    res.status(400).json({ message: "Invalid notification id" });
  }
}

module.exports = { getNotifications, markAllAsRead, markAsRead, deleteNotification };
