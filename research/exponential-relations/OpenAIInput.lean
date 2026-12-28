import ExpRel.Basic
import OAI.NumberTheory.Transcendence.Schanuel.Discrepancy

/-! The one-line adapter from OpenAI's published discrepancy theorem.

This file is intentionally separate from the elementary development. The
upstream theorem is accepted as the arithmetic input of this project.
-/

namespace ExpRel

theorem openAI_realization : Realization :=
  OAI.NumberTheory.Transcendence.Schanuel.exists_derivation_discrepancy_eq

end ExpRel
