import Mathlib

namespace ExpRel

/-- For the algebraic base 1/16, the real power map exchanges 1/4 and 1/2. -/
theorem rational_two_cycle :
    let b := Real.log (1 / 16)
    Real.exp (b * (1 / 4)) = 1 / 2 ∧ Real.exp (b * (1 / 2)) = 1 / 4 ∧
      Real.exp b = 1 / 16 := by
  dsimp only
  refine ⟨?_, ?_, Real.exp_log (by norm_num)⟩
  · rw [show (1 / 16 : ℝ) = (1 / 2) ^ 4 by norm_num, Real.log_pow,
      show (4 : ℕ) * Real.log (1 / 2) * (1 / 4) = Real.log (1 / 2) by push_cast; ring,
      Real.exp_log (by norm_num)]
  · rw [show (1 / 16 : ℝ) = (1 / 4) ^ 2 by norm_num, Real.log_pow,
      show (2 : ℕ) * Real.log (1 / 4) * (1 / 2) = Real.log (1 / 4) by push_cast; ring,
      Real.exp_log (by norm_num)]

end ExpRel
