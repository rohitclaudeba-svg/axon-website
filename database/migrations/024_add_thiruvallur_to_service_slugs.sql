-- Adds the town to every service and rehabilitation page URL for local search,
-- e.g. /services/speech-therapy -> /services/speech-therapy-thiruvallur.
-- The old URLs redirect (see frontend/next.config.mjs). Safe to re-run: slugs
-- that already contain the town are skipped.
UPDATE categories child
JOIN categories parent ON parent.id = child.parent_id
SET child.slug = CONCAT(child.slug, '-thiruvallur')
WHERE parent.slug IN ('services', 'rehabilitation')
  AND child.slug NOT LIKE '%thiruvallur%';
