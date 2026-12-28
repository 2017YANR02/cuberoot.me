import Mathlib

/-! # Signs on a primitive integral grid

Reality of the powers at all the integer labels implies reality of the
base when the labels generate the full group of integers.
-/

namespace ExpRel

theorem real_sign {n : ℕ} [NeZero n] {a : Fin n → ℤ} {d : ℝ} {b : ℂ}
    (hd : 0 < d) (prim : (1 : ℤ) ∈ Submodule.span ℤ (Set.range a))
    (neg : ∃ i, a i < 0)
    (eq : ∀ i, Complex.exp (b * (d : ℂ) * (a i : ℂ)) = (d : ℂ) * (a (finRotate n i) : ℂ)) :
    ∀ i, a (finRotate n i) < 0 ↔ Odd (a i) := by
  let z := Complex.exp (b * (d : ℂ))
  have hz : z ≠ 0 := Complex.exp_ne_zero _
  have he (i : Fin n) : z ^ a i = (d : ℂ) * (a (finRotate n i) : ℂ) := by
    rw [← eq i, mul_comm (b * (d : ℂ)), Complex.exp_int_mul]
  have real_pow (k : ℤ) (hk : k ∈ Submodule.span ℤ (Set.range a)) :
      ∃ r : ℝ, z ^ k = (r : ℂ) := by
    induction hk using Submodule.span_induction with
    | mem x hx =>
      obtain ⟨i, rfl⟩ := hx
      exact ⟨d * (a (finRotate n i) : ℝ), by rw [he, Complex.ofReal_mul, Complex.ofReal_intCast]⟩
    | zero => exact ⟨1, by simp⟩
    | add x y _ _ hx hy =>
      obtain ⟨u, hu⟩ := hx
      obtain ⟨v, hv⟩ := hy
      exact ⟨u * v, by rw [zpow_add₀ hz, hu, hv, Complex.ofReal_mul]⟩
    | smul m x _ hx =>
      obtain ⟨u, hu⟩ := hx
      exact ⟨u ^ m, by rw [smul_eq_mul, mul_comm m x, zpow_mul, hu, Complex.ofReal_zpow]⟩
  obtain ⟨r, hr⟩ := real_pow 1 prim
  rw [zpow_one] at hr
  have sign (i : Fin n) : a (finRotate n i) < 0 ↔ r ^ a i < 0 := by
    have h : r ^ a i = d * (a (finRotate n i) : ℝ) := by
      apply Complex.ofReal_injective
      rw [Complex.ofReal_zpow, ← hr, he, Complex.ofReal_mul, Complex.ofReal_intCast]
    rw [h]
    constructor
    · exact fun hi => mul_neg_of_pos_of_neg hd (by exact_mod_cast hi)
    · intro hi
      exact_mod_cast neg_of_mul_neg_right hi hd.le
  have hrneg : r < 0 := by
    obtain ⟨j, hj⟩ := neg
    obtain ⟨i, rfl⟩ := (finRotate n).surjective j
    exact lt_of_not_ge fun h => ((sign i).mp hj).not_ge (zpow_nonneg h _)
  intro i
  rw [sign i]
  constructor
  · intro hi
    exact Int.not_even_iff_odd.mp fun h => hi.not_ge (h.zpow_nonneg r)
  · exact fun h => h.zpow_neg hrneg

end ExpRel
