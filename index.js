// server/index.js
// Minimal Express tracking server.
// Run with: npm install && node index.js
// Use with a reverse proxy (nginx/caddy) + HTTPS on your domain.

const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "opens.json");

// ── Tiny 1x1 transparent GIF (binary) ────────────────────────────────────────
const PIXEL_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

// ── Simple JSON file DB ───────────────────────────────────────────────────────
function loadDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// ── Routes ────────────────────────────────────────────────────────────────────

// Pixel endpoint — recipient's email client loads this
app.get("/pixel/:id.gif", (req, res) => {
  const { id } = req.params;

  // Only record first open
  const db = loadDB();
  if (!db[id]) {
    db[id] = { opened: true, openedAt: new Date().toISOString() };
    saveDB(db);
    console.log(`[open] ${id}`);
  }

  // Always return the pixel
  res.set({
    "Content-Type": "image/gif",
    "Content-Length": PIXEL_GIF.length,
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    Pragma: "no-cache",
    Expires: "0",
  });
  res.send(PIXEL_GIF);
});

// Status endpoint — extension polls this
app.get("/status/:id", (req, res) => {
  const { id } = req.params;
  const db = loadDB();
  const record = db[id];
  res.json({ opened: !!record?.opened });
});

// Health check
app.get("/health", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Gmail tracker server running on port ${PORT}`);
});
