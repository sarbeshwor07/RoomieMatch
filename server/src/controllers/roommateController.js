/**
 * roommateController.js — fullstack controller for roommate matching.
 */
const { all } = require("../database/db");

function sanitizeUser(user) {
  const { password_hash, ...safe } = user;
  try { safe.hobbies = JSON.parse(safe.hobbies || "[]"); } catch { safe.hobbies = []; }
  try { safe.preferences = JSON.parse(safe.preferences || "{}"); } catch { safe.preferences = {}; }
  return {
    id: safe.id,
    name: safe.name,
    email: safe.email,
    role: safe.role,
    avatar: safe.profile_image || null,
    phone: safe.phone || "",
    university: safe.university || "",
    major: safe.major || "",
    age: Number(safe.age || 20),
    gender: safe.gender || "Other",
    budget: safe.budget || "$500 - $1,000",
    bio: safe.bio || "",
    preferences: safe.preferences,
    hobbies: safe.hobbies,
    isVerified: Boolean(safe.is_verified)
  };
}

async function getRoommates(req, res) {
  try {
    // Return all users who are not admins and not the current user
    const rows = await all(
      "SELECT * FROM users WHERE role != 'admin' AND id != ?",
      [req.user.id]
    );

    const sanitized = rows.map(sanitizeUser);
    return res.json({ roommates: sanitized });
  } catch (err) {
    console.error("[GetRoommates]", err.message);
    return res.status(500).json({ error: "Failed to retrieve roommates." });
  }
}

async function getPublicUser(req, res) {
  try {
    const { get } = require("../database/db");
    const user = await get("SELECT * FROM users WHERE id = ?", [req.params.id]);
    if (!user) return res.status(404).json({ error: "User not found." });
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    console.error("[GetPublicUser]", err.message);
    return res.status(500).json({ error: "Failed to fetch user." });
  }
}

module.exports = {
  getRoommates,
  getPublicUser
};
