/**
 * messageController.js — fullstack controller for messaging and threads.
 */
const { v4: uuidv4 } = require("uuid");
const { run, get, all } = require("../database/db");

// Helper to format messages to camelCase frontend shape
function formatMessage(msg) {
  return {
    id: msg.id,
    senderId: msg.sender_id,
    text: msg.text,
    timestamp: new Date(msg.created_at).toISOString(),
    isRead: Boolean(msg.is_read)
  };
}

async function getThreads(req, res) {
  try {
    const userId = req.user.id;

    // Find all threads where user is a participant
    const participantRows = await all(
      "SELECT thread_id FROM message_thread_participants WHERE user_id = ?",
      [userId]
    );

    const threadIds = participantRows.map(r => r.thread_id);
    if (threadIds.length === 0) {
      return res.json({ threads: [] });
    }

    const threads = [];

    for (const threadId of threadIds) {
      const threadInfo = await get("SELECT * FROM message_threads WHERE id = ?", [threadId]);
      if (!threadInfo) continue;

      // Fetch participants
      const participantsRows = await all(
        "SELECT user_id FROM message_thread_participants WHERE thread_id = ?",
        [threadId]
      );
      const participants = participantsRows.map(r => r.user_id);

      // Fetch messages
      const messagesRows = await all(
        "SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC",
        [threadId]
      );
      const messages = messagesRows.map(formatMessage);

      threads.push({
        id: threadInfo.id,
        propertyId: threadInfo.property_id,
        participants,
        messages
      });
    }

    return res.json({ threads });
  } catch (err) {
    console.error("[GetThreads]", err.message);
    return res.status(500).json({ error: "Failed to retrieve message threads." });
  }
}

async function getMessages(req, res) {
  try {
    const { threadId } = req.params;
    const userId = req.user.id;

    // Mark other participant's messages in this thread as read
    await run(
      "UPDATE messages SET is_read = 1 WHERE thread_id = ? AND sender_id != ?",
      [threadId, userId]
    );

    const messagesRows = await all(
      "SELECT * FROM messages WHERE thread_id = ? ORDER BY created_at ASC",
      [threadId]
    );

    return res.json({ messages: messagesRows.map(formatMessage) });
  } catch (err) {
    console.error("[GetMessages]", err.message);
    return res.status(500).json({ error: "Failed to retrieve messages." });
  }
}

async function sendMessage(req, res) {
  try {
    const { threadId } = req.params;
    const { text } = req.body;
    const senderId = req.user.id;

    if (!text) {
      return res.status(400).json({ error: "Message text is required." });
    }

    const msgId = "msg_" + uuidv4().replace(/-/g, "").substring(0, 16);
    const createdAt = new Date().toISOString().slice(0, 19).replace('T', ' ');

    await run(
      "INSERT INTO messages (id, thread_id, sender_id, text, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)",
      [msgId, threadId, senderId, text, createdAt]
    );

    // Get the other participant in this thread
    const participants = await all(
      "SELECT user_id FROM message_thread_participants WHERE thread_id = ?",
      [threadId]
    );
    const otherParticipant = participants.find(p => p.user_id !== senderId);

    if (otherParticipant) {
      const recipientId = otherParticipant.user_id;

      // Create a notification for real users
      const notifId = "n_" + uuidv4().replace(/-/g, "").substring(0, 16);
      await run(
        `INSERT INTO notifications (id, user_id, title, message, type, reference_id, is_read)
         VALUES (?, ?, 'New Message', ?, 'message', ?, 0)`,
        [notifId, recipientId, `${req.user.name} sent you a message.`, threadId]
      );

      // Bot Simulation: If recipient is one of the mock users (u1, u2, u4, u5)
      const mockUserIds = ["u1", "u2", "u4", "u5"];
      if (mockUserIds.includes(recipientId)) {
        setTimeout(async () => {
          try {
            let replyText = "Thanks for your message! I will look into it and get back to you soon.";
            const lower = text.toLowerCase();
            if (lower.includes("available") || lower.includes("rent")) {
              replyText = "Yes, it's still available! Would you like to schedule a viewing sometime this week?";
            } else if (lower.includes("price") || lower.includes("cost") || lower.includes("deposit")) {
              replyText = "The rent is as listed, and we require a one-month security deposit. Utilities are split evenly.";
            } else if (lower.includes("compatibility") || lower.includes("roommate")) {
              replyText = "I saw our compatibility score is great! I'm free to chat or meet up on campus this Friday.";
            } else if (lower.includes("tour") || lower.includes("visit")) {
              replyText = "I can show you the place this Saturday afternoon around 2 PM. Let me know if that works for you!";
            }

            const botMsgId = "reply_" + uuidv4().replace(/-/g, "").substring(0, 16);
            const botCreatedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');

            await run(
              "INSERT INTO messages (id, thread_id, sender_id, text, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)",
              [botMsgId, threadId, recipientId, replyText, botCreatedAt]
            );

            // Notify the sender (user) that they received a reply
            const botNotifId = "n_" + uuidv4().replace(/-/g, "").substring(0, 16);
            await run(
              `INSERT INTO notifications (id, user_id, title, message, type, reference_id, is_read)
               VALUES (?, ?, 'New Message', ?, 'message', ?, 0)`,
              [botNotifId, senderId, `You received a reply: "${replyText.substring(0, 40)}..."`, threadId]
            );
          } catch (e) {
            console.error("[Bot Simulation Error]", e.message);
          }
        }, 2000); // 2 second delay for bot typing simulation
      }
    }

    const message = await get("SELECT * FROM messages WHERE id = ?", [msgId]);
    return res.status(201).json({ message: formatMessage(message) });
  } catch (err) {
    console.error("[SendMessage]", err.message);
    return res.status(500).json({ error: "Failed to send message." });
  }
}

async function getOrCreateThread(req, res) {
  try {
    const { recipientId, propertyId } = req.body;
    const senderId = req.user.id;

    if (!recipientId) {
      return res.status(400).json({ error: "Recipient ID is required." });
    }

    // Check if thread already exists
    let existingQuery = `
      SELECT p1.thread_id
      FROM message_thread_participants p1
      JOIN message_thread_participants p2 ON p1.thread_id = p2.thread_id
      JOIN message_threads mt ON p1.thread_id = mt.id
      WHERE p1.user_id = ? AND p2.user_id = ?
    `;
    const params = [senderId, recipientId];

    if (propertyId) {
      existingQuery += " AND mt.property_id = ?";
      params.push(propertyId);
    } else {
      existingQuery += " AND mt.property_id IS NULL";
    }

    const existing = await get(existingQuery, params);

    if (existing) {
      return res.json({ threadId: existing.thread_id });
    }

    // Create new thread
    const threadId = "m_" + uuidv4().replace(/-/g, "").substring(0, 16);
    await run(
      "INSERT INTO message_threads (id, property_id) VALUES (?, ?)",
      [threadId, propertyId || null]
    );

    // Insert participants
    await run(
      "INSERT INTO message_thread_participants (thread_id, user_id) VALUES (?, ?), (?, ?)",
      [threadId, senderId, threadId, recipientId]
    );

    return res.status(201).json({ threadId });
  } catch (err) {
    console.error("[GetOrCreateThread]", err.message);
    return res.status(500).json({ error: "Failed to create message thread." });
  }
}

module.exports = {
  getThreads,
  getMessages,
  sendMessage,
  getOrCreateThread
};
