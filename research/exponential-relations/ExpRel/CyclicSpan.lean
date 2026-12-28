import Mathlib

/-! # The common rational step of a finite tuple

A finitely generated additive subgroup of the rationals is a fractional
ideal of the integers. Principality supplies a generator inside the
integer span, so the step also has an integral Bézout representation.
-/

namespace ExpRel
open scoped nonZeroDivisors
open Submodule.IsPrincipal

/-- A positive generator of the integer span of a nonempty tuple of
nonzero rationals, with integral coordinates for each original entry. -/
theorem rational_cyclic_span {n : ℕ} [NeZero n] {x : Fin n → ℚ} (hx : ∀ i, x i ≠ 0) :
    ∃ d : ℚ, 0 < d ∧ d ∈ Submodule.span ℤ (Set.range x) ∧
      ∀ i, ∃ a : ℤ, x i = d * (a : ℚ) := by
  let S := Submodule.span ℤ (Set.range x)
  let I : FractionalIdeal ℤ⁰ ℚ :=
    ⟨S, FractionalIdeal.isFractional_of_fg (Submodule.fg_span (Set.finite_range x))⟩
  have : S.IsPrincipal := FractionalIdeal.isPrincipal I
  have h (i) : ∃ a : ℤ, x i = generator S * (a : ℚ) := by
    obtain ⟨a, ha⟩ := (mem_iff_eq_smul_generator S).mp
      (show x i ∈ S from Submodule.subset_span (Set.mem_range_self i))
    exact ⟨a, by rw [ha, zsmul_eq_mul, mul_comm]⟩
  have hn : generator S ≠ 0 := by
    obtain ⟨a, ha⟩ := h 0
    intro hz
    exact hx 0 (ha.trans (by rw [hz, zero_mul]))
  rcases lt_or_gt_of_ne hn with hneg | hpos
  · refine ⟨-generator S, neg_pos.mpr hneg, S.neg_mem (generator_mem S), fun i => ?_⟩
    obtain ⟨a, ha⟩ := h i
    exact ⟨-a, by rw [Int.cast_neg, neg_mul_neg, ha]⟩
  · exact ⟨generator S, hpos, generator_mem S, h⟩

end ExpRel
