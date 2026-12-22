-- Events posted by the measurement kit to /api/_site/events, in the shape the owner's Studio reads.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS shipsite_events_created ON shipsite_events (created_at);
