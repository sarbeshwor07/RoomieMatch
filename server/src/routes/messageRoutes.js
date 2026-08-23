const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/auth");
const {
  getThreads,
  getMessages,
  sendMessage,
  getOrCreateThread
} = require("../controllers/messageController");

router.get("/threads", requireAuth, getThreads);
router.get("/threads/:threadId", requireAuth, getMessages);
router.post("/threads/:threadId", requireAuth, sendMessage);
router.post("/threads", requireAuth, getOrCreateThread);

module.exports = router;
