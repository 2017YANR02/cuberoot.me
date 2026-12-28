import Mathlib

/-! # A real three-cycle of a complex exponential

The first two edges determine the positive scale. Conversely this scale
and the first edge force the whole cycle, independently of the logarithm
branch used to choose the complex parameter.
-/

namespace ExpRel

private theorem second_edge {d : ℝ} {b : ℂ} (hd : 0 < d)
    (he : Complex.exp (b * (d : ℂ)) = -2 * (d : ℂ)) :
    Complex.exp (b * (-2 * (d : ℂ))) = 4 * (d : ℂ) ↔ 16 * d ^ 3 = 1 := by
  have hne : (d : ℂ) ≠ 0 := by exact_mod_cast hd.ne'
  have e : Complex.exp (b * (-2 * (d : ℂ))) = ((-2 * (d : ℂ)) ^ 2)⁻¹ := by
    rw [show b * (-2 * (d : ℂ)) = -(b * d + b * d) by ring, Complex.exp_neg,
      Complex.exp_add, he, sq]
  rw [e, ← one_div, div_eq_iff (pow_ne_zero 2 (mul_ne_zero (by norm_num) hne)), eq_comm]
  have h : (4 * (d : ℂ)) * (-2 * d) ^ 2 = 16 * (d : ℂ) ^ 3 := by ring
  rw [h]
  norm_cast

theorem real_three_cube {d : ℝ} {b : ℂ} (hd : 0 < d)
    (h1 : Complex.exp (b * (d : ℂ)) = -2 * (d : ℂ))
    (h2 : Complex.exp (b * (-2 * (d : ℂ))) = 4 * (d : ℂ)) : 16 * d ^ 3 = 1 :=
  (second_edge hd h1).mp h2

theorem three_cycle_of_root {d : ℝ} {b : ℂ} (hd : 0 < d) (hpow : 16 * d ^ 3 = 1)
    (he : Complex.exp (b * (d : ℂ)) = -2 * (d : ℂ)) :
    let x : Fin 3 → ℝ := ![d, -2 * d, 4 * d]
    Function.Injective x ∧ ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate 3 i) : ℂ) := by
  have h2 := (second_edge hd he).mpr hpow
  have h3 : Complex.exp (b * (4 * (d : ℂ))) = (d : ℂ) := by
    have hp : 16 * (d : ℂ) ^ 3 = 1 := by exact_mod_cast hpow
    rw [show b * (4 * (d : ℂ)) = (4 : ℕ) * (b * d) by push_cast; ring,
      Complex.exp_nat_mul, he]
    linear_combination (d : ℂ) * hp
  intro x
  constructor
  · intro i j h
    fin_cases i <;> fin_cases j <;> first | rfl | (norm_num [x] at h; linarith)
  · intro i
    norm_num at h2
    fin_cases i <;> norm_num [x, finRotate_apply, he, h2, h3]

theorem exists_real_three :
    ∃ (d : ℝ) (b : ℂ), 0 < d ∧ 16 * d ^ 3 = 1 ∧
      Complex.exp (b * (d : ℂ)) = -2 * (d : ℂ) := by
  let d := Real.exp (-Real.log 16 / 3)
  have hd : 0 < d := Real.exp_pos _
  have hne : (d : ℂ) ≠ 0 := by exact_mod_cast hd.ne'
  refine ⟨d, Complex.log (-2 * (d : ℂ)) / d, hd, ?_, ?_⟩
  · unfold d
    rw [← Real.exp_nat_mul, show (3 : ℕ) * (-Real.log 16 / 3) = -Real.log 16 by push_cast; ring,
      Real.exp_neg, Real.exp_log (by norm_num)]
    norm_num
  · rw [div_mul_cancel₀ _ hne, Complex.exp_log (mul_ne_zero (by norm_num) hne)]

end ExpRel
