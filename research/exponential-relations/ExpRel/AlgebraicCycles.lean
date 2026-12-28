import ExpRel.RationalCycles
import ExpRel.RealCycles
import ExpRel.LogBases

/-! # Removing the exceptional rational case over algebraic bases -/

namespace ExpRel

/-- Every higher cycle at an algebraic base has exact width equal to its
period. This includes every determination of the logarithm. -/
theorem higher_log_width {n : ℕ} (A : Realization) (hn : 3 ≤ n) {b : ℂ}
    (he : IsAlgebraic ℚ (Complex.exp b)) {x : Fin n → ℂ}
    (hi : Function.Injective x) (eq : ∀ i, Complex.exp (b * x i) = x (finRotate n i)) :
    AlgebraicIndependent (tower n) x ∧ ∀ i, x i ∈ tower (n+1) := by
  have hir := irrational_vertex hn hi eq
  have hb : b ≠ 0 := by
    intro h
    obtain ⟨i, hq⟩ := hir
    obtain ⟨j, rfl⟩ := (finRotate n).surjective i
    exact hq 1 (by rw [← eq, h, zero_mul, Complex.exp_zero, Rat.cast_one])
  exact log_base_width A (by omega) hb he hi eq hir

/-- Over an algebraic base there is no all-real cycle of period at least three. -/
theorem no_real_algebraic_base {n : ℕ} (A : Realization) (hn : 3 ≤ n) {b : ℂ}
    (he : IsAlgebraic ℚ (Complex.exp b)) {x : Fin n → ℝ}
    (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) : False := by
  obtain ⟨_, d, i, _, hd, _, hx, _, _⟩ := classify_real_cycle hn hi eq
  have h := (higher_log_width A hn he (Complex.ofReal_injective.comp hi) eq).1
  apply h.transcendental i
  apply IsAlgebraic.of_pow (n := 3) (by decide)
  have hy : (d : ℂ)^3 = (16 : ℂ)⁻¹ := by
    have h' : (16 : ℂ) * (d : ℂ)^3 = 1 := by exact_mod_cast hd
    exact eq_inv_of_mul_eq_one_right h'
  change IsAlgebraic (tower n) ((x i : ℂ)^3)
  rw [hx, hy]
  exact (show IsAlgebraic (tower n) (16 : ℂ) by
    simpa using (isAlgebraic_natCast (R := tower n) 16 : IsAlgebraic (tower n) ((16 : ℕ) : ℂ))).inv

end ExpRel
