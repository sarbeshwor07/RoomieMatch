/**
 * init.js — Creates all MySQL tables if they don't exist and seeds initial mock data.
 * Run once with: node src/database/init.js
 * Also called automatically on server start.
 */
require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { run, get, getPool } = require("./db");

// Mock Users to seed
const seedUsers = [
  {
    id: "u1",
    name: "Alex Mercer",
    email: "alex@user.com",
    password: "password123",
    role: "user",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAWbdkxUHzMNpHlhuEepdA0D8yV5Y0ET3mafJo0chhMbHmTLBoiW0Pv8Jz3GMbVlguA5X_VHSw5p0z7ZYAi11sfmwGMj1oJWct2qmaJJ0qxuOVFvnfivqzqvZHF2ny6faw7z3oqOozqkfABXrnOLFq2Gt1u5QpgF8aHphhC124Rf7vcqrbGGDuXukJi0hCuZKlHmWUSU872r5cBWkqKoSxYcjs1NClclPKyaFKLPQ5RyUMAFtSthKLR",
    phone: "+1 (555) 019-9234",
    isVerified: 1,
    university: "State University",
    major: "Computer Science",
    age: 21,
    gender: "Male",
    budget: "$800 - $1,200",
    bio: "CS junior looking for a quiet study space and a friendly roommate. I enjoy hiking, coding side projects, and cooking.",
    preferences: JSON.stringify({
      smoke: "No",
      pet: "No Pets",
      clean: "High",
      sleep: "Night Owl",
      social: "Medium",
      cooking: "Often"
    }),
    hobbies: JSON.stringify(["Coding", "Hiking", "Cooking", "Board Games"])
  },
  {
    id: "u2",
    name: "Sarah Jenkins",
    email: "sarah@user.com",
    password: "password123",
    role: "user",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuAWbdkxUHzMNpHlhuEepdA0D8yV5Y0ET3mafJo0chhMbHmTLBoiW0Pv8Jz3GMbVlguA5X_VHSw5p0z7ZYAi11sfmwGMj1oJWct2qmaJJ0qxuOVFvnfivqzqvZHF2ny6faw7z3oqOozqkfABXrnOLFq2Gt1u5QpgF8aHphhC124Rf7vcqrbGGDuXukJi0hCuZKlHmWUSU872r5cBWkqKoSxYcjs1NClclPKyaFKLPQ5RyUMAFtSthKLR",
    phone: "+1 (555) 012-3456",
    isVerified: 1,
    university: "City College",
    major: "Business Management",
    age: 28,
    gender: "Female",
    budget: "$1,000 - $1,500",
    bio: "Landlord with 5+ years of experience providing student-friendly housing near the main campus.",
    preferences: JSON.stringify({
      smoke: "No",
      pet: "Pets Allowed",
      clean: "High",
      sleep: "Early Bird",
      social: "Medium",
      cooking: "Sometimes"
    }),
    hobbies: JSON.stringify(["Real Estate", "Gardening", "Cooking"])
  },
  {
    id: "u3",
    name: "Alex Admin",
    email: "admin@roomiematch.com",
    password: "password123",
    role: "admin",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuCRer2CWk50SAt7tgIZKGCqvecJ5VOq3uQsSMC7bIihAjMstUr1jgwwlLyjNOs_fUktKPJihEtqdl64D3vuPTybwLVJJXhyX82YHmp0OpLAfoWolcvXarEnXPnxTjOy00rCwZJ0Xx2lDBagx9aQ11Op1oSwK2NU_drfoVt5slJOkv6gFesY89yl4b9340br__UnXQ5wkfuU4k-p0dh_7Nrmh1la56CtkvWFaqv8Lryz4xycHXIBvJqp",
    phone: "+1 (555) 015-8899",
    isVerified: 1,
    university: "",
    major: "",
    age: 35,
    gender: "Male",
    budget: "",
    bio: "Platform Administrator.",
    preferences: JSON.stringify({}),
    hobbies: JSON.stringify([])
  },
  {
    id: "u4",
    name: "Marcus Brody",
    email: "marcus@user.com",
    password: "password123",
    role: "user",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuC6c4I0b0gIn_1sLvBNu8eni3NZ2KK1UArMcl8IXZj8vmgtXoTafm97gsa5TSyQXpR7tE1nzVFcX_EkRDsgMTM3A6GtUHKwX3fWkyZ3F1lMUGMwfkOXKl8ys1VNWBnVpS09vRfCzIg7SsUjm28ah-lVSF2BBjo2A29N0Yv0saI_vJqjefJcbduHi9pwCJUKSl3UpNC1ytb28NoIxMLhuFfTIYf70yo2P3aeTjKJ0SFBT0-HImeznIRW",
    phone: "+1 (555) 014-4589",
    isVerified: 1,
    university: "State University",
    major: "Business Administration",
    age: 22,
    gender: "Male",
    budget: "$900 - $1,300",
    bio: "Outgoing senior in business. Very active, loves soccer, and is looking for a roommate who doesn't mind occasional study groups in the living room.",
    preferences: JSON.stringify({
      smoke: "No",
      pet: "Pets Allowed",
      clean: "Medium",
      sleep: "Early Bird",
      social: "High",
      cooking: "Sometimes"
    }),
    hobbies: JSON.stringify(["Soccer", "Netflix", "Cooking", "Photography"])
  },
  {
    id: "u5",
    name: "Chloe Henderson",
    email: "chloe@user.com",
    password: "password123",
    role: "user",
    avatar: "https://lh3.googleusercontent.com/aida-public/AB6AXuBy47hsK5Waz3XyvYoDPr16VkbS6xbJ9okD-OhfUHbpaR2fHx1pCzBnAkg7wY1_4d7A4CWjW8DV2f_WjWmP22uLxCzeIax7gAsH8PXwbymVE_iGPEQL5Suslg-pQ7SxcxKauRaycDgmagwDQJMknYeReVojp0HIp81w0vr66wEUSLzZK7zHe8WYhwBvC1vMfyhFsc9Vj3YndGfzpKFmkkZBMC_ScmLrsAgWU33Gj1NkF6Eo2U-0beuk",
    phone: "+1 (555) 017-7722",
    isVerified: 0,
    university: "State University",
    major: "Graphic Design",
    age: 20,
    gender: "Female",
    budget: "$700 - $1,050",
    bio: "Sophomore doing graphic design. I keep my space very clean and decorated. Love indoor plants, cafe hopping, and listening to indie music.",
    preferences: JSON.stringify({
      smoke: "No",
      pet: "Dog or Cat Allowed",
      clean: "High",
      sleep: "Night Owl",
      social: "High",
      cooking: "Often"
    }),
    hobbies: JSON.stringify(["Painting", "Indoor Plants", "Indie Music", "Thrifting"])
  }
];

const seedProperties = [
  {
    id: "p1",
    owner_id: "u2",
    title: "University Gardens Apartment",
    address: "104 University Ave, Suite 3B",
    city: "Metro City",
    type: "Apartment",
    bedrooms: 2,
    bathrooms: 2,
    price: 950,
    deposit: 950,
    description: "Spacious 2-bedroom apartment just a short 5-minute walk to the main gates of State University. Fully furnished kitchen, central heating & air conditioning, high-speed fiber internet, and on-site laundry facilities. Quiet building perfect for studious tenants.",
    is_verified: 1,
    amenities: JSON.stringify(["Wifi", "Air Conditioning", "On-site Laundry", "Parking Spot", "Fully Furnished", "Dishwasher"]),
    rules: JSON.stringify(["No smoking", "No loud parties after 10 PM", "Cats allowed"]),
    available_from: "2026-09-01",
    status: "active",
    images: [
      { id: "pi1", image_path: "https://lh3.googleusercontent.com/aida-public/AB6AXuCw198F3RReoAWQPDB6NBvw5ITvvjUJWnfgJ0h4eFG3yULmEEENUJT-eaYDrCdOKVlD-zLMi0WGnIVlaQhOKvcqs8lu9UcBbBH-Qe1i21rLIxCZxsvd59tEVBy6kSBNFxDMXhpJdY6rqmCtF8uQ3kFALY9GEdsaumK0Y7m5LtgKXTr63aJYRuft8TaU1PvS79p3tU2NCT402jvJrmqJjQaxpWNLjiUqcaZwwkmG1nC__PfFe0nsJVrHQEwrZ8nTT4STJg", is_primary: 1 }
    ]
  },
  {
    id: "p2",
    owner_id: "u2",
    title: "Modern Townhouse with Backyard",
    address: "452 Maple Street",
    city: "Metro City",
    type: "Townhouse",
    bedrooms: 3,
    bathrooms: 2.5,
    price: 1250,
    deposit: 1250,
    description: "Beautiful 3-bedroom, 2.5-bathroom townhouse with a modern open-concept kitchen, hardwood floors, and a lovely fenced backyard. Private parking included. Utilities (water/gas) are partially included in rent.",
    is_verified: 1,
    amenities: JSON.stringify(["Wifi", "Air Conditioning", "In-unit Laundry", "Private Backyard", "Garage Parking", "Dishwasher", "Microwave"]),
    rules: JSON.stringify(["No smoking", "No pets", "Quiet hours from 11 PM"]),
    available_from: "2026-09-15",
    status: "active",
    images: [
      { id: "pi2", image_path: "https://lh3.googleusercontent.com/aida-public/AB6AXuCw198F3RReoAWQPDB6NBvw5ITvvjUJWnfgJ0h4eFG3yULmEEENUJT-eaYDrCdOKVlD-zLMi0WGnIVlaQhOKvcqs8lu9UcBbBH-Qe1i21rLIxCZxsvd59tEVBy6kSBNFxDMXhpJdY6rqmCtF8uQ3kFALY9GEdsaumK0Y7m5LtgKXTr63aJYRuft8TaU1PvS79p3tU2NCT402jvJrmqJjQaxpWNLjiUqcaZwwkmG1nC__PfFe0nsJVrHQEwrZ8nTT4STJg", is_primary: 1 }
    ]
  },
  {
    id: "p3",
    owner_id: "u2",
    title: "Cozy Studio near Library",
    address: "88 College Road, Apt 1A",
    city: "Metro City",
    type: "Studio",
    bedrooms: 1,
    bathrooms: 1,
    price: 750,
    deposit: 750,
    description: "Cozy studio apartment situated right next to the campus library and student union center. Features a kitchenette, modern bathroom, and pull-down Murphy bed. Ideal for single graduate students or busy juniors.",
    is_verified: 0,
    amenities: JSON.stringify(["Wifi", "Heating", "On-site Laundry", "Security Access"]),
    rules: JSON.stringify(["No smoking", "Pets allowed with deposit"]),
    available_from: "2026-10-01",
    status: "active",
    images: [
      { id: "pi3", image_path: "https://lh3.googleusercontent.com/aida-public/AB6AXuCw198F3RReoAWQPDB6NBvw5ITvvjUJWnfgJ0h4eFG3yULmEEENUJT-eaYDrCdOKVlD-zLMi0WGnIVlaQhOKvcqs8lu9UcBbBH-Qe1i21rLIxCZxsvd59tEVBy6kSBNFxDMXhpJdY6rqmCtF8uQ3kFALY9GEdsaumK0Y7m5LtgKXTr63aJYRuft8TaU1PvS79p3tU2NCT402jvJrmqJjQaxpWNLjiUqcaZwwkmG1nC__PfFe0nsJVrHQEwrZ8nTT4STJg", is_primary: 1 }
    ]
  }
];

const seedApplications = [
  {
    id: "a1",
    property_id: "p1",
    tenant_id: "u1",
    owner_id: "u2",
    status: "pending",
    message: "Hi, I am Alex! I'm a Computer Science junior at State University. I would love to rent your place.",
    history: JSON.stringify([
      { status: "submitted", date: "2026-08-15 10:00:00", label: "Application submitted by Alex Mercer" }
    ])
  }
];

const seedMessages = [
  {
    id: "m1",
    property_id: "p1",
    participants: ["u1", "u2"],
    messages: [
      { id: "msg1_1", sender_id: "u1", text: "Hello! Is the room in University Gardens Apartment still available for September?", created_at: "2026-08-15 11:05:00", is_read: 1 },
      { id: "msg1_2", sender_id: "u2", text: "Yes, it is! I've received a couple of applications but haven't made a final decision yet. Have you submitted your application?", created_at: "2026-08-15 11:15:00", is_read: 1 },
      { id: "msg1_3", sender_id: "u1", text: "Yes, I just did! I'm a student at State Uni, clean and quiet. Let me know if you need any references.", created_at: "2026-08-15 11:20:00", is_read: 1 },
      { id: "msg1_4", sender_id: "u2", text: "Perfect, thank you Alex! I'll review it and get back to you by tomorrow. Would you like to schedule a virtual tour?", created_at: "2026-08-15 11:30:00", is_read: 0 }
    ]
  },
  {
    id: "m2",
    property_id: null,
    participants: ["u1", "u4"],
    messages: [
      { id: "msg2_1", sender_id: "u4", text: "Hey Alex! I saw we matched with a 92% compatibility score. Are you looking to team up for a place near campus?", created_at: "2026-08-16 14:00:00", is_read: 1 },
      { id: "msg2_2", sender_id: "u1", text: "Hey Marcus! Yeah, absolutely. I'm currently looking at a 2-bedroom at University Gardens. It's $950/month total, so $475 each. Super close to CS department.", created_at: "2026-08-16 14:15:00", is_read: 1 },
      { id: "msg2_3", sender_id: "u4", text: "Oh, that sounds perfect! That's well within my budget. Do you know if there is parking? I have a car.", created_at: "2026-08-16 14:22:00", is_read: 1 },
      { id: "msg2_4", sender_id: "u1", text: "Yes, the listing says parking spot is available. Let's apply together!", created_at: "2026-08-16 14:30:00", is_read: 1 }
    ]
  }
];

async function initDatabase() {
  const dbName   = process.env.DB_NAME || "roomiematch";
  const isProduction = process.env.NODE_ENV === "production";
  // Set RESET_DB=true in local dev to wipe and re-seed the database.
  // Never set this in production — it destroys all real user data.
  const resetDb  = !isProduction && process.env.RESET_DB === "true";

  console.log(`Initialising RoomieMatch database: ${dbName}... [env=${process.env.NODE_ENV || "development"}, reset=${resetDb}]`);

  // Connect without a database selected so we can CREATE DATABASE IF NOT EXISTS
  const connection = await mysql.createConnection({
    host:     process.env.DB_HOST || "localhost",
    user:     process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    port:     Number(process.env.DB_PORT || 3306)
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await connection.end();

  // ── Only drop & recreate tables when explicitly requested in development ──
  if (resetDb) {
    console.log("RESET_DB=true — dropping all tables for a clean re-seed...");
    await run("SET FOREIGN_KEY_CHECKS = 0");
    await run("DROP TABLE IF EXISTS notifications");
    await run("DROP TABLE IF EXISTS messages");
    await run("DROP TABLE IF EXISTS message_thread_participants");
    await run("DROP TABLE IF EXISTS message_threads");
    await run("DROP TABLE IF EXISTS applications");
    await run("DROP TABLE IF EXISTS google_auth_pending");
    await run("DROP TABLE IF EXISTS property_images");
    await run("DROP TABLE IF EXISTS properties");
    await run("DROP TABLE IF EXISTS verification_docs");
    await run("DROP TABLE IF EXISTS otp_verifications");
    await run("DROP TABLE IF EXISTS users");
    await run("SET FOREIGN_KEY_CHECKS = 1");
  }

  // Now create tables
  // ── Users ──────────────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id            VARCHAR(36) PRIMARY KEY,
      name          VARCHAR(255) NOT NULL,
      email         VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255),
      role          VARCHAR(50) NOT NULL DEFAULT 'user',
      google_id     VARCHAR(255) UNIQUE,
      profile_image TEXT,
      phone         VARCHAR(50),
      university    VARCHAR(255),
      major         VARCHAR(255),
      age           INT DEFAULT 20,
      gender        VARCHAR(50) DEFAULT 'Other',
      budget        VARCHAR(50) DEFAULT '$500 - $1,000',
      bio           TEXT,
      hobbies       TEXT,
      preferences   TEXT,
      is_verified   TINYINT DEFAULT 0,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  // ── OTP Verifications ──────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS otp_verifications (
      id           VARCHAR(36) PRIMARY KEY,
      user_id      VARCHAR(36),
      email        VARCHAR(255) NOT NULL,
      otp_hash     VARCHAR(255) NOT NULL,
      expires_at   TIMESTAMP NOT NULL,
      attempts     INT DEFAULT 0,
      verified     INT DEFAULT 0,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      verified_at  TIMESTAMP NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      KEY idx_otp_email (email),
      KEY idx_otp_user (user_id)
    )
  `);

  // ── Identity Verification Documents ───────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS verification_docs (
      id               VARCHAR(36) PRIMARY KEY,
      user_id          VARCHAR(36) NOT NULL UNIQUE,
      document_path    TEXT NOT NULL,
      document_type    VARCHAR(100) NOT NULL,
      status           VARCHAR(50) NOT NULL DEFAULT 'PENDING',
      rejection_reason TEXT,
      submitted_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      reviewed_at      TIMESTAMP NULL,
      reviewed_by      VARCHAR(36),
      FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
      KEY idx_vdoc_status (status)
    )
  `);

  // ── Properties ─────────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS properties (
      id             VARCHAR(36) PRIMARY KEY,
      owner_id       VARCHAR(36) NOT NULL,
      title          VARCHAR(255) NOT NULL,
      address        VARCHAR(255) NOT NULL,
      city           VARCHAR(255) NOT NULL DEFAULT 'Metro City',
      type           VARCHAR(100) NOT NULL DEFAULT 'Apartment',
      bedrooms       INT DEFAULT 1,
      bathrooms      DOUBLE DEFAULT 1,
      price          DOUBLE NOT NULL,
      deposit        DOUBLE DEFAULT 0,
      description    TEXT,
      amenities      TEXT,
      rules          TEXT,
      available_from VARCHAR(50),
      status         VARCHAR(50) NOT NULL DEFAULT 'active',
      is_verified    TINYINT DEFAULT 0,
      created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ── Property Images ────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS property_images (
      id          VARCHAR(36) PRIMARY KEY,
      property_id VARCHAR(36) NOT NULL,
      image_path  TEXT NOT NULL,
      is_primary  TINYINT DEFAULT 0,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
      KEY idx_propimg_property (property_id)
    )
  `);

  // ── Google Auth Tokens (pending OTP state) ─────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS google_auth_pending (
      id            VARCHAR(36) PRIMARY KEY,
      google_id     VARCHAR(255) NOT NULL,
      email         VARCHAR(255) NOT NULL,
      name          VARCHAR(255),
      picture_url   TEXT,
      email_verified TINYINT DEFAULT 0,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at    TIMESTAMP NOT NULL
    )
  `);

  // ── Applications ───────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS applications (
      id          VARCHAR(36) PRIMARY KEY,
      property_id VARCHAR(36) NOT NULL,
      tenant_id   VARCHAR(36) NOT NULL,
      owner_id    VARCHAR(36) NOT NULL,
      status      VARCHAR(50) NOT NULL DEFAULT 'pending',
      applied_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      message     TEXT,
      history     TEXT,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
      FOREIGN KEY (tenant_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ── Message Threads ────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS message_threads (
      id          VARCHAR(36) PRIMARY KEY,
      property_id VARCHAR(36) NULL,
      created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL
    )
  `);

  // ── Thread Participants ───────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS message_thread_participants (
      thread_id VARCHAR(36) NOT NULL,
      user_id   VARCHAR(36) NOT NULL,
      PRIMARY KEY (thread_id, user_id),
      FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ── Messages ───────────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS messages (
      id         VARCHAR(36) PRIMARY KEY,
      thread_id  VARCHAR(36) NOT NULL,
      sender_id  VARCHAR(36) NOT NULL,
      text       TEXT NOT NULL,
      is_read    TINYINT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (thread_id) REFERENCES message_threads(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ── Notifications ──────────────────────────────────────────────────────────
  await run(`
    CREATE TABLE IF NOT EXISTS notifications (
      id           VARCHAR(36) PRIMARY KEY,
      user_id      VARCHAR(36) NOT NULL,
      title        VARCHAR(255) NOT NULL,
      message      TEXT NOT NULL,
      type         VARCHAR(50) NOT NULL,
      reference_id VARCHAR(36),
      is_read      TINYINT DEFAULT 0,
      created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // ── Seeding ────────────────────────────────────────────────────────────────
  const usersCount = await get("SELECT COUNT(*) as count FROM users");
  if (usersCount.count === 0) {
    console.log("Seeding mock users...");
    const salt = await bcrypt.genSalt(10);
    const defaultHash = await bcrypt.hash("password123", salt);

    for (const u of seedUsers) {
      await run(
        `INSERT INTO users (id, name, email, password_hash, role, google_id, profile_image, phone, university, major, age, gender, budget, bio, hobbies, preferences, is_verified)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [u.id, u.name, u.email, defaultHash, u.role, u.avatar, u.phone, u.university, u.major, u.age, u.gender, u.budget, u.bio, u.hobbies, u.preferences, u.isVerified]
      );
    }

    console.log("Seeding mock properties...");
    for (const p of seedProperties) {
      await run(
        `INSERT INTO properties (id, owner_id, title, address, city, type, bedrooms, bathrooms, price, deposit, description, amenities, rules, available_from, status, is_verified)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.id, p.owner_id, p.title, p.address, p.city, p.type, p.bedrooms, p.bathrooms, p.price, p.deposit, p.description, p.amenities, p.rules, p.available_from, p.status, p.is_verified]
      );

      for (const img of p.images) {
        await run(
          `INSERT INTO property_images (id, property_id, image_path, is_primary) VALUES (?, ?, ?, ?)`,
          [img.id, p.id, img.image_path, img.is_primary]
        );
      }
    }

    console.log("Seeding mock applications...");
    for (const app of seedApplications) {
      await run(
        `INSERT INTO applications (id, property_id, tenant_id, owner_id, status, message, history)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [app.id, app.property_id, app.tenant_id, app.owner_id, app.status, app.message, app.history]
      );
    }

    console.log("Seeding mock message threads and messages...");
    for (const thread of seedMessages) {
      await run(
        `INSERT INTO message_threads (id, property_id) VALUES (?, ?)`,
        [thread.id, thread.property_id]
      );

      for (const participant of thread.participants) {
        await run(
          `INSERT INTO message_thread_participants (thread_id, user_id) VALUES (?, ?)`,
          [thread.id, participant]
        );
      }

      for (const msg of thread.messages) {
        await run(
          `INSERT INTO messages (id, thread_id, sender_id, text, is_read, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [msg.id, thread.id, msg.sender_id, msg.text, msg.is_read, msg.created_at]
        );
      }
    }

    console.log("Database seeded successfully.");
  } else {
    console.log("Database already seeded.");
  }

  console.log("Database initialised successfully.");
}

module.exports = { initDatabase };

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => { console.error(err); process.exit(1); });
}
