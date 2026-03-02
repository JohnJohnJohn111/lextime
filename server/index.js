require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const Anthropic = require("@anthropic-ai/sdk");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3001;

// DB setup
const dbDir = process.env.DB_PATH || "./data";
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
const db = new Database(path.join(dbDir, "lextime.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    matter_number TEXT NOT NULL,
    matter_name TEXT,
    description TEXT NOT NULL,
    hours REAL NOT NULL,
    billable INTEGER DEFAULT 1,
    rate REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS matters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    matter_number TEXT UNIQUE NOT NULL,
    matter_name TEXT NOT NULL,
    client TEXT,
    rate REAL DEFAULT 0,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

app.use(cors());
app.use(express.json());

// Serve static frontend in production
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../client/build")));
}

// ── Entries ──────────────────────────────────────────────
app.get("/api/entries", (req, res) => {
  const { month, year } = req.query;
  let entries;
  if (month && year) {
    const prefix = `${year}-${String(month).padStart(2, "0")}`;
    entries = db.prepare("SELECT * FROM entries WHERE date LIKE ? ORDER BY date DESC, id DESC").all(`${prefix}%`);
  } else {
    entries = db.prepare("SELECT * FROM entries ORDER BY date DESC, id DESC LIMIT 200").all();
  }
  res.json(entries);
});

app.get("/api/entries/date/:date", (req, res) => {
  const entries = db.prepare("SELECT * FROM entries WHERE date = ? ORDER BY id ASC").all(req.params.date);
  res.json(entries);
});

app.post("/api/entries", (req, res) => {
  const { date, matter_number, matter_name, description, hours, billable, rate } = req.body;
  if (!date || !matter_number || !description || hours == null) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const rounded = Math.round(hours * 4) / 4;
  const stmt = db.prepare(
    "INSERT INTO entries (date, matter_number, matter_name, description, hours, billable, rate) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  const info = stmt.run(date, matter_number, matter_name || "", description, rounded, billable ? 1 : 0, rate || 0);
  const entry = db.prepare("SELECT * FROM entries WHERE id = ?").get(info.lastInsertRowid);
  res.json(entry);
});

app.put("/api/entries/:id", (req, res) => {
  const { matter_number, matter_name, description, hours, billable, rate } = req.body;
  const rounded = Math.round(hours * 4) / 4;
  db.prepare(
    "UPDATE entries SET matter_number=?, matter_name=?, description=?, hours=?, billable=?, rate=?, updated_at=datetime('now') WHERE id=?"
  ).run(matter_number, matter_name || "", description, rounded, billable ? 1 : 0, rate || 0, req.params.id);
  const entry = db.prepare("SELECT * FROM entries WHERE id = ?").get(req.params.id);
  res.json(entry);
});

app.delete("/api/entries/:id", (req, res) => {
  db.prepare("DELETE FROM entries WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// ── Matters ──────────────────────────────────────────────
app.get("/api/matters", (req, res) => {
  const matters = db.prepare("SELECT * FROM matters WHERE active = 1 ORDER BY matter_number ASC").all();
  res.json(matters);
});

app.post("/api/matters", (req, res) => {
  const { matter_number, matter_name, client, rate } = req.body;
  try {
    const info = db.prepare(
      "INSERT INTO matters (matter_number, matter_name, client, rate) VALUES (?, ?, ?, ?)"
    ).run(matter_number, matter_name, client || "", rate || 0);
    res.json(db.prepare("SELECT * FROM matters WHERE id = ?").get(info.lastInsertRowid));
  } catch (e) {
    res.status(400).json({ error: "Matter number already exists" });
  }
});

app.delete("/api/matters/:id", (req, res) => {
  db.prepare("UPDATE matters SET active = 0 WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// ── Stats ─────────────────────────────────────────────────
app.get("/api/stats", (req, res) => {
  const { year, month } = req.query;
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  const total = db.prepare("SELECT COALESCE(SUM(hours),0) as total FROM entries WHERE date LIKE ?").get(`${prefix}%`);
  const byMatter = db.prepare(
    "SELECT matter_number, matter_name, SUM(hours) as hours FROM entries WHERE date LIKE ? GROUP BY matter_number ORDER BY hours DESC"
  ).all(`${prefix}%`);
  const daily = db.prepare(
    "SELECT date, SUM(hours) as hours FROM entries WHERE date LIKE ? GROUP BY date ORDER BY date"
  ).all(`${prefix}%`);
  res.json({ total: total.total, byMatter, daily });
});

// ── AI Improve ───────────────────────────────────────────
app.post("/api/improve", async (req, res) => {
  const { text, matter_number, matter_name } = req.body;
  if (!text) return res.status(400).json({ error: "No text provided" });

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });

  try {
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: `You are a legal billing assistant. Improve this time entry description for a law firm billing record.

Matter: ${matter_number}${matter_name ? ` - ${matter_name}` : ""}
Original description: "${text}"

Rules:
- Use clear, professional legal billing language
- Be specific about the legal work performed
- Use action verbs (Review, Draft, Analyze, Correspond, Conference, Research, Prepare)
- Keep it concise but descriptive (1-3 sentences max)
- Do NOT include time or dollar amounts
- Return ONLY the improved description text, nothing else`
        }
      ]
    });
    res.json({ improved: message.content[0].text.trim() });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "AI service error: " + e.message });
  }
});

// ── AI Suggest ────────────────────────────────────────────
app.post("/api/suggest", async (req, res) => {
  const { matter_number, matter_name, recent_entries } = req.body;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "ANTHROPIC_API_KEY not configured" });

  try {
    const client = new Anthropic({ apiKey });
    const context = recent_entries?.length
      ? `Recent entries for this matter:\n${recent_entries.slice(0, 5).map(e => `- ${e.description}`).join("\n")}`
      : "";
    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: `You are a legal billing assistant. Suggest 3 concise time entry descriptions for matter "${matter_number}${matter_name ? ` - ${matter_name}` : ""}".
${context}
Return a JSON array of 3 strings, each a professional billing description. No other text.`
        }
      ]
    });
    let suggestions = [];
    try {
      const raw = message.content[0].text.trim().replace(/```json|```/g, "");
      suggestions = JSON.parse(raw);
    } catch (_) {
      suggestions = [message.content[0].text.trim()];
    }
    res.json({ suggestions });
  } catch (e) {
    res.status(500).json({ error: "AI service error" });
  }
});

// SPA fallback
if (process.env.NODE_ENV === "production") {
  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../client/build/index.html"));
  });
}

app.listen(PORT, () => console.log(`LexTime server running on port ${PORT}`));
