import Mathlib
import OAI.NumberTheory.Transcendence.Schanuel.Ax.Residue
import OAI.NumberTheory.Transcendence.Shared.FieldDerivation

/-! # A nonconstant logarithmic slope

The residue principle is applied to one multiplicative coordinate. If the slope
were algebraic, the logarithmic differential of that coordinate would be exact.
-/

namespace ExpRel

open OAI.NumberTheory.Transcendence
open OAI.NumberTheory.Transcendence.Schanuel

/-- A logarithmic differential of a transcendental element cannot be an
algebraic multiple of an exact differential. -/
theorem slope_transcendental {x y c : ℂ} (hy : Transcendental ℚ y)
    (hs : ∀ D : Derivation ℚ ℂ ℂ, D y / y = c * D x) : Transcendental ℚ c := by
  intro hc
  obtain ⟨m, hm, -, h⟩ := Ax.residue (⊥ : IntermediateField ℚ ℂ)
    (fun _ : Unit => y) (fun _ => c * x) () (hy.extendScalars _)
  have hzero := h (fun _ => 1) (fun _ => one_mem _) (by
    intro D _
    simp [dotProduct, disc_apply, Derivation.leibniz, smul_eq_mul,
      FieldDerivation.deriv_zero_of_isAlgebraic D hc, hs D])
  exact hm (by simpa [dotProduct] using hzero)

end ExpRel
