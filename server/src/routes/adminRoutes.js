/**
 * adminRoutes.js — All routes require authentication + admin role.
 */
const express = require("express");
const router  = express.Router();
const { requireAuth, requireAdmin } = require("../middleware/auth");
const {
  listUsers,
  getUser,
  deleteUser,
  toggleUserVerification,
  getStats
} = require("../controllers/adminController");

// Apply auth + admin check to every route in this file
router.use(requireAuth, requireAdmin);

// ── Users ──────────────────────────────────────────────────────────────────
router.get("/users",              listUsers);
router.get("/users/:id",          getUser);
router.delete("/users/:id",       deleteUser);
router.patch("/users/:id/verify", toggleUserVerification);

// ── Stats / Analytics ──────────────────────────────────────────────────────
router.get("/stats",              getStats);

module.exports = router;
