/**
 * adminController.js — Admin-only endpoints for user management and platform stats.
 * All routes require requireAuth + requireAdmin middleware (enforced in adminRoutes.js).
 */
const { run, get, all } = require("../database/db");

// ── Helper: sanitize a user row for API response ──────────────────────────
function sanitizeUser(u) {
  const { password_hash, ...safe } = u;
  try { safe.hobbies     = JSON.parse(safe.hobbies     || "[]"); } catch { safe.hobbies = []; }
  try { safe.preferences = JSON.parse(safe.preferences || "{}"); } catch { safe.preferences = {}; }
  return safe;
}

// ── GET /api/admin/users ───────────────────────────────────────────────────
// Returns all users with optional search/role filter.
async function listUsers(req, res) {
  try {
    const { search, role } = req.query;
    let query = "SELECT * FROM users WHERE 1=1";
    const params = [];

    if (role) {
      query += " AND role = ?";
      params.push(role);
    }
    if (search) {
      query += " AND (name LIKE ? OR email LIKE ?)";
      const s = `%${search}%`;
      params.push(s, s);
    }
    query += " ORDER BY created_at DESC";

    const rows = await all(query, params);

    // Attach verification doc status to each user
    const enriched = await Promise.all(
      rows.map(async (u) => {
        const doc = await get(
          "SELECT status, document_type, submitted_at FROM verification_docs WHERE user_id = ?",
          [u.id]
        );
        const safe = sanitizeUser(u);
        safe.verificationDoc = doc
          ? { status: doc.status, type: doc.document_type, submittedAt: doc.submitted_at }
          : { status: "Unverified" };
        return safe;
      })
    );

    return res.json({ users: enriched });
  } catch (err) {
    console.error("[AdminListUsers]", err.message);
    return res.status(500).json({ error: "Failed to retrieve users." });
  }
}

// ── GET /api/admin/users/:id ──────────────────────────────────────────────
async function getUser(req, res) {
  try {
    const user = await get("SELECT * FROM users WHERE id = ?", [req.params.id]);
    if (!user) return res.status(404).json({ error: "User not found." });

    const doc = await get(
      "SELECT status, document_type, submitted_at FROM verification_docs WHERE user_id = ?",
      [user.id]
    );
    const safe = sanitizeUser(user);
    safe.verificationDoc = doc
      ? { status: doc.status, type: doc.document_type, submittedAt: doc.submitted_at }
      : { status: "Unverified" };

    return res.json({ user: safe });
  } catch (err) {
    console.error("[AdminGetUser]", err.message);
    return res.status(500).json({ error: "Failed to retrieve user." });
  }
}

// ── DELETE /api/admin/users/:id ───────────────────────────────────────────
async function deleteUser(req, res) {
  try {
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ error: "You cannot delete your own admin account." });
    }
    const user = await get("SELECT id, role FROM users WHERE id = ?", [id]);
    if (!user) return res.status(404).json({ error: "User not found." });
    if (user.role === "admin") {
      return res.status(403).json({ error: "Cannot delete another admin account." });
    }
    await run("DELETE FROM users WHERE id = ?", [id]);
    return res.json({ message: "User deleted successfully." });
  } catch (err) {
    console.error("[AdminDeleteUser]", err.message);
    return res.status(500).json({ error: "Failed to delete user." });
  }
}

// ── PATCH /api/admin/users/:id/verify ────────────────────────────────────
// Toggle is_verified flag directly on the user row.
async function toggleUserVerification(req, res) {
  try {
    const { id } = req.params;
    const { isVerified } = req.body;

    const user = await get("SELECT id FROM users WHERE id = ?", [id]);
    if (!user) return res.status(404).json({ error: "User not found." });

    await run("UPDATE users SET is_verified = ? WHERE id = ?", [isVerified ? 1 : 0, id]);

    return res.json({
      message: `User verification status set to ${isVerified ? "verified" : "unverified"}.`
    });
  } catch (err) {
    console.error("[AdminToggleVerification]", err.message);
    return res.status(500).json({ error: "Failed to update verification status." });
  }
}

// ── GET /api/admin/stats ──────────────────────────────────────────────────
// Returns platform-wide counts for the dashboard and analytics.
async function getStats(req, res) {
  try {
    const [
      totalUsers,
      usersByRole,
      verifiedUsers,
      totalProperties,
      activeProperties,
      verifiedProperties,
      totalApplications,
      appsByStatus,
      pendingVerificationDocs
    ] = await Promise.all([
      get("SELECT COUNT(*) AS count FROM users"),
      all("SELECT role, COUNT(*) AS count FROM users GROUP BY role"),
      get("SELECT COUNT(*) AS count FROM users WHERE is_verified = 1"),
      get("SELECT COUNT(*) AS count FROM properties"),
      get("SELECT COUNT(*) AS count FROM properties WHERE status = 'active'"),
      get("SELECT COUNT(*) AS count FROM properties WHERE is_verified = 1"),
      get("SELECT COUNT(*) AS count FROM applications"),
      all("SELECT status, COUNT(*) AS count FROM applications GROUP BY status"),
      get("SELECT COUNT(*) AS count FROM verification_docs WHERE status = 'PENDING'")
    ]);

    // Build role map
    const roleMap = {};
    for (const row of usersByRole) roleMap[row.role] = row.count;

    // Build application status map
    const appStatusMap = {};
    for (const row of appsByStatus) appStatusMap[row.status] = row.count;

    return res.json({
      users: {
        total: totalUsers.count,
        verified: verifiedUsers.count,
        byRole: roleMap
      },
      properties: {
        total: totalProperties.count,
        active: activeProperties.count,
        verified: verifiedProperties.count
      },
      applications: {
        total: totalApplications.count,
        byStatus: appStatusMap
      },
      verifications: {
        pending: pendingVerificationDocs.count
      }
    });
  } catch (err) {
    console.error("[AdminGetStats]", err.message);
    return res.status(500).json({ error: "Failed to retrieve stats." });
  }
}

module.exports = { listUsers, getUser, deleteUser, toggleUserVerification, getStats };
