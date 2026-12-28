import Mathlib
import OAI.NumberTheory.Transcendence.Shared.FieldDerivation

/-! Logarithmic slopes of one-dimensional algebraic correspondences. -/

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

/-- The coefficient in `dy / y = c dx` is nonzero and is fixed by every derivation
annihilating `x`. The derivations here are field derivations, with no continuity assumed. -/
theorem slope_exists {x y : ℂ} (hx : Transcendental ℚ x) (hy : Transcendental ℚ y)
    (halg : IsAlgebraic (IntermediateField.adjoin ℚ ({x} : Set ℂ)) y) :
    ∃ c : ℂ, c ≠ 0 ∧ (∀ D : Derivation ℚ ℂ ℂ, D y / y = c * D x) ∧
      (∀ D : Derivation ℚ ℂ ℂ, D x = 0 → D c = 0) := by
  obtain ⟨E, hE⟩ := derivation_of_independent
    (show AlgebraicIndependent ℚ (fun _ : Unit => x) from
      algebraicIndependent_unique_type_iff.mpr hx) (fun _ => 1)
  have hEx : E x = 1 := hE ()
  have hxy (D : Derivation ℚ ℂ ℂ) (h : D x = 0) : D y = 0 :=
    deriv_zero_of_isAlgebraic_adjoin halg (by simpa using h)
  have hchain (D : Derivation ℚ ℂ ℂ) : D y = D x * E y := by
    have heq : D y = (D x • E) y :=
      deriv_eq_of_isAlgebraic_adjoin halg (by simp [Derivation.smul_apply, hEx])
    simpa only [Derivation.smul_apply, smul_eq_mul] using heq
  refine ⟨E y / y, div_ne_zero ?_ hy.ne_zero, ?_, ?_⟩
  · intro he
    exact hy (isAlgebraic_iff_deriv_zero.mpr fun D => by rw [hchain D, he, mul_zero])
  · intro D
    rw [hchain D, mul_div_assoc, mul_comm]
  · intro D hDx
    -- The commutator annihilates x and hence also y.
    have hbr : ⁅D, E⁆ y = 0 := hxy _ (by
      rw [Derivation.commutator_apply, hEx, hDx, D.map_one_eq_zero, map_zero, sub_zero])
    rw [Derivation.commutator_apply, hxy D hDx, map_zero, sub_zero] at hbr
    rw [D.leibniz_div_const _ _ (hxy D hDx), hbr, smul_zero]

end ExpRel
