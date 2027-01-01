-- All original imports are preserved byte-for-byte in the 2026-03-12 backup
-- (4ff2c8053f:recon/backup/recons_backup.json). These offsets apply only to
-- that reviewed data. Stop rather than guessing if the source has changed.
LOCK TABLE recons, edits IN SHARE ROW EXCLUSIVE MODE;
DO $$
DECLARE
  source_digest text;
BEGIN
  SELECT encode(sha256(convert_to(string_agg(id::text || ':' || recon, E'\n' ORDER BY id), 'UTF8')), 'hex')
    INTO source_digest FROM recons WHERE recon IS NOT NULL;
  IF source_digest <> '8c5b005376ce1ee0ae2594170ef045f95cb5294620b105a0a2321c42d5b18842' THEN
    RAISE EXCEPTION 'Original reconstruction imports differ from the reviewed backup';
  END IF;
  IF EXISTS (
    SELECT FROM edits e WHERE e.fields ? 'recon' AND NOT EXISTS (
      SELECT FROM edit_history h WHERE h.solve_id = e.solve_id
        AND h.after_fields::jsonb ->> 'recon' = e.fields ->> 'recon'
    )
  ) THEN
    RAISE EXCEPTION 'Unarchived reconstruction edit';
  END IF;
END $$;

-- Keep existing solutions. For missing ones, use only the lines after the
-- verified scramble or take the entire body when it starts with real moves.
WITH missing AS (
  SELECT id, string_to_array(recon, E'\n') AS lines,
    CASE
      WHEN recon IN ('-', 'STM /=TPS', 'CMLL', 'No vid') THEN NULL
      WHEN id = 691 THEN 6  -- Markdown export with a title, scramble and footer.
      WHEN id IN (492,495) THEN 3 -- Missing scramble column or reordered commuting moves.
      WHEN id = 671 THEN 2       -- Scramble is present only in the import.
      WHEN btrim(split_part(recon, E'\n', 1)) IN (btrim(optimal_scramble), btrim(wca_scramble), btrim(scramble)) THEN 2
      WHEN btrim(split_part(recon, E'\n', 2)) IN (btrim(optimal_scramble), btrim(wca_scramble), btrim(scramble)) THEN 3
      WHEN id IN (1182,1184,1282,1476,1616,1869,1872,2083) THEN 1
      ELSE 0
    END AS first_move
  FROM recons WHERE recon IS NOT NULL AND NULLIF(solution, '') IS NULL
)
UPDATE recons r SET
  solution = CASE WHEN first_move > 0 THEN (
    SELECT string_agg(regexp_replace(btrim(lines[i]), '(\S)[ \t]*//[ \t]*', '\1 // '), E'\n' ORDER BY i)
    FROM generate_series(first_move, CASE WHEN r.id = 691 THEN 12 ELSE cardinality(lines) END) i
  ) END,
  scramble = CASE WHEN coalesce(nullif(optimal_scramble,''), nullif(wca_scramble,''), nullif(scramble,'')) IS NULL
    AND r.id IN (492,671,691) THEN btrim(lines[CASE r.id WHEN 492 THEN 2 WHEN 671 THEN 1 WHEN 691 THEN 3 END])
    ELSE scramble END,
  stm = CASE WHEN r.id = 691 THEN coalesce(stm, 36) ELSE stm END,
  tps = CASE WHEN r.id = 691 THEN coalesce(tps, 7.84) ELSE tps END,
  note = CASE
    WHEN r.id = 691 THEN concat_ws(E'\n', nullif(note,''), lines[1], btrim(lines[18]))
    WHEN r.id = 1436 THEN concat_ws(E'\n', nullif(note,''), lines[1]) -- QTM is not STM.
    WHEN recon IN ('CMLL', 'No vid') THEN concat_ws(E'\n', nullif(note,''), recon)
    ELSE note END
FROM missing WHERE r.id = missing.id;

DO $$
BEGIN
  IF EXISTS (
    SELECT FROM recons WHERE NULLIF(solution, '') IS NULL
      AND recon NOT IN ('-', 'STM /=TPS', 'CMLL', 'No vid')
  ) THEN
    RAISE EXCEPTION 'Unclassified reconstruction text';
  END IF;
END $$;

-- The obsolete edit key was never preferred over an existing solution.
-- Leave all other overrides and the original audit snapshots intact.
UPDATE edits SET fields = fields - 'recon' WHERE fields ? 'recon';
ALTER TABLE edits ADD CONSTRAINT edits_solution_body CHECK (
  NOT (fields ? 'recon') AND (fields ->> 'solution') !~* '(^|[\r\n])\s*(\d+\s*)?[SHQ]TM\M'
);
ALTER TABLE recons DROP COLUMN recon,
  ADD CONSTRAINT recons_solution_body CHECK (solution !~* '(^|[\r\n])\s*(\d+\s*)?[SHQ]TM\M');
