-- Add permanent total visits (person-times / 人次) counter in Cloudflare D1,
-- seeded from existing unique visitors so visits >= visitors seamlessly.

INSERT OR IGNORE INTO atlas_engagement_counters (kind, total)
SELECT 'pageview', COALESCE((SELECT total FROM atlas_engagement_counters WHERE kind = 'visit'), 0);
