/**
 * notificationRoutes.js — User notification endpoints.
 */
const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/auth");
const { v4: uuidv4 }  = require("uuid");
const { run, get, all } = require("../database/db");

// GET /api/notifications — fetch all notifications for the current user
router.get("/", requireAuth, async (req, res) => {
  try {
    const rows = await all(
      "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100",
      [req.user.id]
    );
    return res.json({ notifications: rows });
  } catch (err) {
    console.error("[GetNotifications]", err.message);
    return res.status(500).json({ error: "Failed to fetch notifications." });
  }
});

// PATCH /api/notifications/:id/read — mark one as read
router.patch("/:id/read", requireAuth, async (req, res) => {
  try {
    await run(
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    return res.json({ message: "Marked as read." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update notification." });
  }
});

// PATCH /api/notifications/read-all — mark all as read
router.patch("/read-all", requireAuth, async (req, res) => {
  try {
    await run(
      "UPDATE notifications SET is_read = 1 WHERE user_id = ?",
      [req.user.id]
    );
    return res.json({ message: "All marked as read." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update notifications." });
  }
});

// DELETE /api/notifications/:id — delete one notification
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    await run(
      "DELETE FROM notifications WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    return res.json({ message: "Notification deleted." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete notification." });
  }
});

module.exports = router;
