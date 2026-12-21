-- Messages sent through the contact page, in the shape the owner's Studio inbox reads.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS shipsite_contact_messages_created ON shipsite_contact_messages (created_at);

-- One row per visitor key: sends in the current hour, and when that hour resets.
CREATE TABLE IF NOT EXISTS shipsite_contact_rate (
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
