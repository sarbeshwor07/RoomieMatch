/**
 * propertyController.js — fullstack controller for property listings.
 */
const { v4: uuidv4 } = require("uuid");
const { run, get, all } = require("../database/db");

// Helper to format database property row to frontend format
function formatProperty(p, images = []) {
  let amenities = [];
  let rules = [];
  try { amenities = JSON.parse(p.amenities || "[]"); } catch { amenities = []; }
  try { rules = JSON.parse(p.rules || "[]"); } catch { rules = []; }

  return {
    id: p.id,
    ownerId: p.owner_id,
    title: p.title,
    address: p.address,
    city: p.city,
    type: p.type,
    bedrooms: Number(p.bedrooms),
    bathrooms: Number(p.bathrooms),
    price: Number(p.price),
    deposit: Number(p.deposit),
    description: p.description,
    isVerified: Boolean(p.is_verified),
    amenities,
    rules,
    availableFrom: p.available_from,
    status: p.status,
    images: images.length > 0 ? images.map(img => img.image_path) : ["https://lh3.googleusercontent.com/aida-public/AB6AXuCw198F3RReoAWQPDB6NBvw5ITvvjUJWnfgJ0h4eFG3yULmEEENUJT-eaYDrCdOKVlD-zLMi0WGnIVlaQhOKvcqs8lu9UcBbBH-Qe1i21rLIxCZxsvd59tEVBy6kSBNFxDMXhpJdY6rqmCtF8uQ3kFALY9GEdsaumK0Y7m5LtgKXTr63aJYRuft8TaU1PvS79p3tU2NCT402jvJrmqJjQaxpWNLjiUqcaZwwkmG1nC__PfFe0nsJVrHQEwrZ8nTT4STJg"],
    created_at: p.created_at,
    updated_at: p.updated_at
  };
}

async function getProperties(req, res) {
  try {
    const { ownerId, search, city, type, bedrooms, bathrooms, minPrice, maxPrice } = req.query;

    let query = "SELECT * FROM properties WHERE 1=1";
    const params = [];

    // Filter by owner
    if (ownerId) {
      query += " AND owner_id = ?";
      params.push(ownerId);
    } else if (req.user.role !== "admin") {
      // Non-admins can only see active properties, or their own properties
      query += " AND (status = 'active' OR owner_id = ?)";
      params.push(req.user.id);
    }

    // Additional filters
    if (city) {
      query += " AND city = ?";
      params.push(city);
    }
    if (type) {
      query += " AND type = ?";
      params.push(type);
    }
    if (bedrooms) {
      query += " AND bedrooms >= ?";
      params.push(Number(bedrooms));
    }
    if (bathrooms) {
      query += " AND bathrooms >= ?";
      params.push(Number(bathrooms));
    }
    if (minPrice) {
      query += " AND price >= ?";
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      query += " AND price <= ?";
      params.push(Number(maxPrice));
    }
    if (search) {
      query += " AND (title LIKE ? OR address LIKE ? OR description LIKE ?)";
      const s = `%${search}%`;
      params.push(s, s, s);
    }

    query += " ORDER BY created_at DESC";

    const rows = await all(query, params);

    // Fetch primary images for all properties in parallel
    const enriched = await Promise.all(
      rows.map(async (p) => {
        const images = await all(
          "SELECT image_path FROM property_images WHERE property_id = ? ORDER BY is_primary DESC, created_at ASC",
          [p.id]
        );
        return formatProperty(p, images);
      })
    );

    return res.json({ properties: enriched });
  } catch (err) {
    console.error("[GetProperties]", err.message);
    return res.status(500).json({ error: "Failed to retrieve properties." });
  }
}

async function getPropertyDetails(req, res) {
  try {
    const { id } = req.params;
    const p = await get("SELECT * FROM properties WHERE id = ?", [id]);

    if (!p) {
      return res.status(404).json({ error: "Property not found." });
    }

    const images = await all(
      "SELECT image_path FROM property_images WHERE property_id = ? ORDER BY is_primary DESC, created_at ASC",
      [p.id]
    );

    return res.json({ property: formatProperty(p, images) });
  } catch (err) {
    console.error("[GetPropertyDetails]", err.message);
    return res.status(500).json({ error: "Failed to retrieve property details." });
  }
}

async function addProperty(req, res) {
  try {
    const { title, address, city, type, bedrooms, bathrooms, price, deposit, description, amenities, rules, availableFrom } = req.body;
    const ownerId = req.user.id;

    if (!title || !address || !price) {
      return res.status(400).json({ error: "Title, address, and price are required." });
    }

    const id = "p_" + uuidv4().replace(/-/g, "").substring(0, 16);
    const amenitiesStr = JSON.stringify(amenities || []);
    const rulesStr = JSON.stringify(rules || []);

    await run(
      `INSERT INTO properties (id, owner_id, title, address, city, type, bedrooms, bathrooms, price, deposit, description, amenities, rules, available_from, status, is_verified)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0)`,
      [
        id,
        ownerId,
        title,
        address,
        city || "Metro City",
        type || "Apartment",
        Number(bedrooms || 1),
        Number(bathrooms || 1),
        Number(price),
        Number(deposit || price || 0),
        description || "",
        amenitiesStr,
        rulesStr,
        availableFrom || new Date().toISOString().split("T")[0]
      ]
    );

    const p = await get("SELECT * FROM properties WHERE id = ?", [id]);
    return res.status(201).json({ property: formatProperty(p) });
  } catch (err) {
    console.error("[AddProperty]", err.message);
    return res.status(500).json({ error: "Failed to list property." });
  }
}

async function editProperty(req, res) {
  try {
    const { id } = req.params;
    const { title, address, city, type, bedrooms, bathrooms, price, deposit, description, amenities, rules, availableFrom, status } = req.body;

    const property = await get("SELECT owner_id FROM properties WHERE id = ?", [id]);
    if (!property) {
      return res.status(404).json({ error: "Property not found." });
    }

    // Owner or admin only
    if (property.owner_id !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied." });
    }

    const updateFields = [];
    const params = [];

    if (title !== undefined) { updateFields.push("title = ?"); params.push(title); }
    if (address !== undefined) { updateFields.push("address = ?"); params.push(address); }
    if (city !== undefined) { updateFields.push("city = ?"); params.push(city); }
    if (type !== undefined) { updateFields.push("type = ?"); params.push(type); }
    if (bedrooms !== undefined) { updateFields.push("bedrooms = ?"); params.push(Number(bedrooms)); }
    if (bathrooms !== undefined) { updateFields.push("bathrooms = ?"); params.push(Number(bathrooms)); }
    if (price !== undefined) { updateFields.push("price = ?"); params.push(Number(price)); }
    if (deposit !== undefined) { updateFields.push("deposit = ?"); params.push(Number(deposit)); }
    if (description !== undefined) { updateFields.push("description = ?"); params.push(description); }
    if (amenities !== undefined) { updateFields.push("amenities = ?"); params.push(JSON.stringify(amenities)); }
    if (rules !== undefined) { updateFields.push("rules = ?"); params.push(JSON.stringify(rules)); }
    if (availableFrom !== undefined) { updateFields.push("available_from = ?"); params.push(availableFrom); }
    if (status !== undefined) { updateFields.push("status = ?"); params.push(status); }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: "No fields to update." });
    }

    params.push(id);
    await run(`UPDATE properties SET ${updateFields.join(", ")}, updated_at = NOW() WHERE id = ?`, params);

    const p = await get("SELECT * FROM properties WHERE id = ?", [id]);
    const images = await all("SELECT image_path FROM property_images WHERE property_id = ?", [id]);

    return res.json({ property: formatProperty(p, images), message: "Property updated successfully." });
  } catch (err) {
    console.error("[EditProperty]", err.message);
    return res.status(500).json({ error: "Failed to update property." });
  }
}

async function deleteProperty(req, res) {
  try {
    const { id } = req.params;
    const property = await get("SELECT owner_id FROM properties WHERE id = ?", [id]);

    if (!property) {
      return res.status(404).json({ error: "Property not found." });
    }

    if (property.owner_id !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied." });
    }

    // Deleting property deletes images due to CASCADE constraint
    await run("DELETE FROM properties WHERE id = ?", [id]);

    return res.json({ message: "Property removed successfully." });
  } catch (err) {
    console.error("[DeleteProperty]", err.message);
    return res.status(500).json({ error: "Failed to remove property." });
  }
}

async function verifyProperty(req, res) {
  try {
    const { id } = req.params;
    const { isVerified } = req.body; // boolean

    const property = await get("SELECT id FROM properties WHERE id = ?", [id]);
    if (!property) {
      return res.status(404).json({ error: "Property not found." });
    }

    await run("UPDATE properties SET is_verified = ?, updated_at = NOW() WHERE id = ?", [isVerified ? 1 : 0, id]);

    return res.json({ message: `Property verification status updated to ${isVerified ? 'verified' : 'unverified'}.` });
  } catch (err) {
    console.error("[VerifyProperty]", err.message);
    return res.status(500).json({ error: "Failed to verify property." });
  }
}

module.exports = {
  getProperties,
  getPropertyDetails,
  addProperty,
  editProperty,
  deleteProperty,
  verifyProperty
};
