-- Backstop for direct imports and repeat submissions. Some historical rows
-- reuse incorrect round/attempt coordinates for different official results.
-- Keep those intact. The API locks and checks the attempt even if the
-- submitted result changes, including WCA round/event aliases.
CREATE UNIQUE INDEX recons_public_wca_result_unique ON recons (
  upper(btrim(person_id)), upper(btrim(comp_wca_id)), lower(btrim(event)),
  lower(btrim(round)), solve_num, COALESCE(NULLIF(btrim(value), ''), raw_time::text, '')
) WHERE official = 'wca' AND visibility = 'public' AND record_type = 'reconstruction'
    AND btrim(person_id) <> '' AND btrim(comp_wca_id) <> ''
    AND btrim(event) <> '' AND btrim(round) <> '' AND solve_num > 0;
