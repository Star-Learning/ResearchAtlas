-- Cloudflare D1 schema for Research Atlas permanent deduplicated engagement stats.
-- Uses a PRIMARY KEY deduplication table paired with O(1) counter rows so every
-- page load reads at most 3 rows regardless of total historical visitor volume.

CREATE TABLE IF NOT EXISTS atlas_engagement_events (
  kind TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (kind, visitor_hash)
);

CREATE TABLE IF NOT EXISTS atlas_engagement_counters (
  kind TEXT PRIMARY KEY,
  total INTEGER NOT NULL DEFAULT 0
);

INSERT OR IGNORE INTO atlas_engagement_counters (kind, total) VALUES ('visit', 0);
INSERT OR IGNORE INTO atlas_engagement_counters (kind, total) VALUES ('like', 0);
