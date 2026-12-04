-- The release runner wraps this metadata-only cutover in one transaction.
-- Never rewrite live rows here. Existing years remain valid inline anchors.
SET LOCAL lock_timeout = '2s';
DO $migration$
BEGIN
  IF NOT pg_try_advisory_xact_lock(1129665108, 1398030676) THEN
    RAISE EXCEPTION 'Another stats import is active';
  END IF;
END $migration$;
-- SQL views bind to relation OIDs across renames. Refuse an unknown dependent
-- view rather than letting it bypass reconstruction after rows are compacted.
LOCK TABLE historical_ranks_snapshot IN ACCESS EXCLUSIVE MODE;
DO $dependencies$
BEGIN
  IF EXISTS (
    SELECT FROM pg_depend d JOIN pg_rewrite r ON r.oid = d.objid
    WHERE d.classid = 'pg_rewrite'::regclass AND d.refclassid = 'pg_class'::regclass
      AND d.refobjid = 'historical_ranks_snapshot'::regclass
  ) THEN RAISE EXCEPTION 'Rebind dependent annual ranking views before compaction'; END IF;
END $dependencies$;
ALTER TABLE historical_ranks_snapshot RENAME TO historical_ranks_year_storage;
ALTER TABLE historical_ranks_year_storage ADD COLUMN pb_detail_year smallint,
  ADD CONSTRAINT hrs_direct_pb_details CHECK (pb_detail_year IS NULL OR (
    pb_detail_year < year AND
    ROW(best_single_comp_id, best_single_date, best_single_attempts,
        best_average_comp_id, best_average_date, best_average_attempts) IS NULL
  )) NOT VALID;

-- A unique primary-key lookup restores both PBs, including partially NULL
-- tuples. Queries that only need scores/ranks can eliminate this LEFT JOIN.
CREATE VIEW historical_ranks_snapshot AS
SELECT s.event_id, s.year, s.wca_id, s.single, s.average, s.country_id,
       s.single_world_rank, s.single_country_rank, s.single_continent_rank,
       s.avg_world_rank, s.avg_country_rank, s.avg_continent_rank,
       COALESCE(s.best_single_comp_id, a.best_single_comp_id) AS best_single_comp_id,
       COALESCE(s.best_single_date, a.best_single_date) AS best_single_date,
       COALESCE(s.best_single_attempts, a.best_single_attempts) AS best_single_attempts,
       COALESCE(s.best_average_comp_id, a.best_average_comp_id) AS best_average_comp_id,
       COALESCE(s.best_average_date, a.best_average_date) AS best_average_date,
       COALESCE(s.best_average_attempts, a.best_average_attempts) AS best_average_attempts
FROM historical_ranks_year_storage s
LEFT JOIN historical_ranks_year_storage a
  ON (a.event_id,a.year,a.wca_id) = (s.event_id,s.pb_detail_year,s.wca_id);

-- Keep existing read grants on the public query surface as well as the table.
DO $grants$
DECLARE privilege record;
BEGIN
  FOR privilege IN
    SELECT x.grantee, x.is_grantable, NULL::text AS column_name
    FROM pg_class t CROSS JOIN LATERAL aclexplode(t.relacl) x
    WHERE t.oid = 'historical_ranks_year_storage'::regclass AND x.privilege_type = 'SELECT'
    UNION ALL
    SELECT x.grantee, x.is_grantable, a.attname::text
    FROM pg_attribute a CROSS JOIN LATERAL aclexplode(a.attacl) x
    WHERE a.attrelid = 'historical_ranks_year_storage'::regclass AND x.privilege_type = 'SELECT'
  LOOP
    EXECUTE format('GRANT SELECT%s ON historical_ranks_snapshot TO %s%s',
      CASE WHEN privilege.column_name IS NULL THEN '' ELSE format(' (%I)', privilege.column_name) END,
      CASE WHEN privilege.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(privilege.grantee)) END,
      CASE WHEN privilege.is_grantable THEN ' WITH GRANT OPTION' ELSE '' END);
  END LOOP;
END $grants$;
