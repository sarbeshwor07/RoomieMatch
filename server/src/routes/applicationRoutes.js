const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const {
  getApplications,
  applyForProperty,
  updateApplicationStatus
} = require("../controllers/applicationController");

router.get("/", requireAuth, getApplications);
router.post("/", requireAuth, applyForProperty);
router.patch("/:id/status", requireAuth, updateApplicationStatus);

module.exports = router;
