import Mathlib
import ExpRel.CyclicSpan

/-! # Normalizing rational exponential cycles

The exponential of an integral combination of the arguments is a product of
integer powers of their rational images. Taking the positive generator of
the additive subgroup therefore gives a single rational base. No branch
choice or positivity assumption on that base is needed.
-/

namespace ExpRel

private theorem exp_on_span {ι : Type} {b : ℂ} {x : ι → ℚ}
    (h : ∀ i, ∃ r : ℚ, Complex.exp (b * (x i : ℂ)) = (r : ℂ))
    {d : ℚ} (hd : d ∈ Submodule.span ℤ (Set.range x)) :
    ∃ r : ℚ, Complex.exp (b * (d : ℂ)) = (r : ℂ) := by
  induction hd using Submodule.span_induction with
  | mem y hy =>
    obtain ⟨i, rfl⟩ := hy
    exact h i
  | zero => exact ⟨1, by simp⟩
  | add y z _ _ hy hz =>
    obtain ⟨r, hr⟩ := hy
    obtain ⟨s, hs⟩ := hz
    exact ⟨r * s, by rw [Rat.cast_add, mul_add, Complex.exp_add, hr, hs, Rat.cast_mul]⟩
  | smul a y _ hy =>
    obtain ⟨r, hr⟩ := hy
    refine ⟨r ^ a, ?_⟩
    rw [zsmul_eq_mul, Rat.cast_mul, Rat.cast_intCast, mul_left_comm, Complex.exp_int_mul, hr,
      Rat.cast_zpow]

/-- In a rational cycle for a complex exponential, write the coordinates
as integer multiples of a common positive step. Each successor equals a
power of one nonzero rational number, with the same integer as exponent. -/
theorem rational_scale {n : ℕ} [NeZero n] {b : ℂ} {x : Fin n → ℚ}
    (hx : ∀ i, x i ≠ 0)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) :
    ∃ (d r : ℚ) (a : Fin n → ℤ), 0 < d ∧ r ≠ 0 ∧
      (∀ i, x i = d * (a i : ℚ)) ∧ ∀ i, x (finRotate n i) = r ^ a i := by
  obtain ⟨d, hd, hspan, hmul⟩ := rational_cyclic_span hx
  choose a ha using hmul
  obtain ⟨r, hr⟩ := exp_on_span (b := b) (fun i => ⟨_, eq i⟩) hspan
  refine ⟨d, r, a, hd, ?_, ha, fun i => ?_⟩
  · intro hzero
    rw [hzero, Rat.cast_zero] at hr
    exact Complex.exp_ne_zero _ hr
  · apply Rat.cast_injective (α := ℂ)
    rw [← eq i, ha i, Rat.cast_mul, Rat.cast_intCast, ← mul_assoc, mul_comm _ (a i : ℂ),
      Complex.exp_int_mul, hr, Rat.cast_zpow]

end ExpRel
