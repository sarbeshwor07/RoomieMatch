/**
 * applicationController.js — fullstack controller for rental applications.
 */
const { v4: uuidv4 } = require("uuid");
const { run, get, all } = require("../database/db");

function formatApplication(row) {
  let history = [];
  try { history = JSON.parse(row.history || "[]"); } catch { history = []; }

  return {
    id: row.id,
    propertyId: row.property_id,
    propertyTitle: row.propertyTitle,
    propertyAddress: row.propertyAddress,
    tenantId: row.tenant_id,
    tenantName: row.tenantName,
    ownerId: row.owner_id,
    ownerName: row.ownerName,
    status: row.status,
    appliedAt: row.applied_at,
    message: row.message,
    history
  };
}

async function getApplications(req, res) {
  try {
    let query = `
      SELECT a.*, p.title as propertyTitle, p.address as propertyAddress, 
             ut.name as tenantName, uo.name as ownerName
      FROM applications a
      JOIN properties p ON a.property_id = p.id
      JOIN users ut ON a.tenant_id = ut.id
      JOIN users uo ON a.owner_id = uo.id
    `;
    const params = [];

    if (req.user.role !== "admin") {
      query += " WHERE a.tenant_id = ? OR a.owner_id = ?";
      params.push(req.user.id, req.user.id);
    }

    query += " ORDER BY a.applied_at DESC";

    const rows = await all(query, params);
    const formatted = rows.map(formatApplication);

    return res.json({ applications: formatted });
  } catch (err) {
    console.error("[GetApplications]", err.message);
    return res.status(500).json({ error: "Failed to retrieve applications." });
  }
}

async function applyForProperty(req, res) {
  try {
    const { propertyId, ownerId, message } = req.body;
    const tenantId = req.user.id;
    const tenantName = req.user.name;

    if (!propertyId || !ownerId) {
      return res.status(400).json({ error: "Property ID and Owner ID are required." });
    }

    // Check if property exists
    const property = await get("SELECT title FROM properties WHERE id = ?", [propertyId]);
    if (!property) {
      return res.status(404).json({ error: "Property not found." });
    }

    // Check for existing pending application
    const existing = await get(
      "SELECT id FROM applications WHERE property_id = ? AND tenant_id = ? AND status = 'pending'",
      [propertyId, tenantId]
    );

    if (existing) {
      return res.status(400).json({ error: "You already have a pending application for this property." });
    }

    const appRawId = uuidv4().replace(/-/g, "").substring(0, 16);
    const id = "a_" + appRawId;
    const appliedAt = new Date().toISOString().slice(0, 19).replace('T', ' '); // MySQL DATETIME format
    const history = JSON.stringify([
      { status: "submitted", date: appliedAt, label: `Application submitted by ${tenantName}` }
    ]);

    await run(
      `INSERT INTO applications (id, property_id, tenant_id, owner_id, status, applied_at, message, history)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
      [id, propertyId, tenantId, ownerId, appliedAt, message || "Hi, I am interested in renting this property.", history]
    );

    // Create notification for owner
    const notifId = "n_" + uuidv4().replace(/-/g, "").substring(0, 16);
    await run(
      `INSERT INTO notifications (id, user_id, title, message, type, reference_id, is_read)
       VALUES (?, ?, ?, ?, 'application', ?, 0)`,
      [
        notifId,
        ownerId,
        "New Application Received",
        `${tenantName} applied for your property: "${property.title}"`,
        id
      ]
    );

    const app = await get(
      `SELECT a.*, p.title as propertyTitle, p.address as propertyAddress, 
             ut.name as tenantName, uo.name as ownerName
      FROM applications a
      JOIN properties p ON a.property_id = p.id
      JOIN users ut ON a.tenant_id = ut.id
      JOIN users uo ON a.owner_id = uo.id
      WHERE a.id = ?`,
      [id]
    );

    return res.status(201).json({ application: formatApplication(app), success: true });
  } catch (err) {
    console.error("[ApplyForProperty]", err.message);
    return res.status(500).json({ error: "Failed to submit application." });
  }
}

async function updateApplicationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved', 'rejected', 'cancelled'
    const actorId = req.user.id;
    const actorName = req.user.name;

    const app = await get("SELECT * FROM applications WHERE id = ?", [id]);
    if (!app) {
      return res.status(404).json({ error: "Application not found." });
    }

    // Auth validation
    if (status === "cancelled") {
      if (app.tenant_id !== actorId) {
        return res.status(403).json({ error: "Only the applicant can cancel this application." });
      }
    } else {
      if (app.owner_id !== actorId && req.user.role !== "admin") {
        return res.status(403).json({ error: "Only the landlord can update the application status." });
      }
    }

    let history = [];
    try { history = JSON.parse(app.history || "[]"); } catch { history = []; }
    history.push({
      status,
      date: new Date().toISOString().slice(0, 19).replace('T', ' '),
      label: `Application status updated to ${status} by ${actorName}`
    });

    await run(
      "UPDATE applications SET status = ?, history = ? WHERE id = ?",
      [status, JSON.stringify(history), id]
    );

    // Notifications
    const notifId = "n_" + uuidv4().replace(/-/g, "").substring(0, 16);
    if (status === "cancelled") {
      // Notify owner
      await run(
        `INSERT INTO notifications (id, user_id, title, message, type, reference_id, is_read)
         VALUES (?, ?, 'Application Cancelled', ?, 'application', ?, 0)`,
        [notifId, app.owner_id, `${actorName} has cancelled their application.`, id]
      );
    } else {
      // Notify tenant
      await run(
        `INSERT INTO notifications (id, user_id, title, message, type, reference_id, is_read)
         VALUES (?, ?, ?, ?, 'application', ?, 0)`,
        [
          notifId,
          app.tenant_id,
          `Application ${status.toUpperCase()}`,
          `Your application was ${status} by the landlord.`,
          id
        ]
      );
    }

    const updated = await get(
      `SELECT a.*, p.title as propertyTitle, p.address as propertyAddress, 
             ut.name as tenantName, uo.name as ownerName
      FROM applications a
      JOIN properties p ON a.property_id = p.id
      JOIN users ut ON a.tenant_id = ut.id
      JOIN users uo ON a.owner_id = uo.id
      WHERE a.id = ?`,
      [id]
    );

    return res.json({ application: formatApplication(updated), success: true });
  } catch (err) {
    console.error("[UpdateApplicationStatus]", err.message);
    return res.status(500).json({ error: "Failed to update application." });
  }
}

module.exports = {
  getApplications,
  applyForProperty,
  updateApplicationStatus
};
