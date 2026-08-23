const express = require("express");
const router  = express.Router();
const { requireAuth } = require("../middleware/auth");
const { getRoommates, getPublicUser } = require("../controllers/roommateController");

router.get("/",     requireAuth, getRoommates);
router.get("/:id",  requireAuth, getPublicUser);  // GET /api/roommates/:id — fetch any user's public profile

module.exports = router;
