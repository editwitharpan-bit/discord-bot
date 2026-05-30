// database.js
const Database = require('better-sqlite3');
const db = new Database('db.sqlite');

// Create table if it doesn't exist — runs once
db.exec(`
  CREATE TABLE IF NOT EXISTS study_hours (
    user_id TEXT PRIMARY KEY,
    username TEXT,
    total_seconds INTEGER DEFAULT 0
  )
`);

// Add seconds to a user's total
function addTime(userId, username, seconds) {
  const existing = db.prepare('SELECT * FROM study_hours WHERE user_id = ?').get(userId);
  if (existing) {
    db.prepare('UPDATE study_hours SET total_seconds = total_seconds + ?, username = ? WHERE user_id = ?')
      .run(seconds, username, userId);
  } else {
    db.prepare('INSERT INTO study_hours (user_id, username, total_seconds) VALUES (?, ?, ?)')
      .run(userId, username, seconds);
  }
}

// Get top N users sorted by hours
function getLeaderboard(limit = 10) {
  return db.prepare('SELECT * FROM study_hours ORDER BY total_seconds DESC LIMIT ?').all(limit);
}

module.exports = { addTime, getLeaderboard };