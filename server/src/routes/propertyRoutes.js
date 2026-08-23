const express = require("express");
const router = express.Router();
const { requireAuth, requireAdmin } = require("../middleware/auth");
const {
  getProperties,
  getPropertyDetails,
  addProperty,
  editProperty,
  deleteProperty,
  verifyProperty
} = require("../controllers/propertyController");

// Basic CRUD routes
router.get("/", requireAuth, getProperties);
router.get("/:id", requireAuth, getPropertyDetails);
router.post("/", requireAuth, addProperty);
router.put("/:id", requireAuth, editProperty);
router.delete("/:id", requireAuth, deleteProperty);

// Admin-only verification toggle
router.patch("/:id/verify", requireAuth, requireAdmin, verifyProperty);

module.exports = router;
