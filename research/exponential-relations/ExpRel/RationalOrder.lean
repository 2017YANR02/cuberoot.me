import ExpRel.RealOrder

/-! # An order obstruction for rational exponential cycles -/

namespace ExpRel

/-- In a rational cycle of length at least three the signs cannot all agree.
The absolute values would form a cycle of a monotone or antitone real map. -/
theorem same_sign_impossible {n : ℕ} [NeZero n] {b : ℂ} {x : Fin n → ℚ}
    (hn : 3 ≤ n) (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ))
    (hs : (∀ i, 0 < x i) ∨ (∀ i, x i < 0)) : False := by
  let y : Fin n → ℝ := fun i => x i
  have hy : Function.Injective y := by
    intro i j e
    apply hi
    exact_mod_cast (show (x i : ℝ) = (x j : ℝ) from e)
  apply same_sign_real_impossible hn hy (b := b)
  · simpa only [y, Complex.ofReal_ratCast] using eq
  · rcases hs with hp | hm
    · exact .inl fun i => by dsimp [y]; exact_mod_cast hp i
    · exact .inr fun i => by dsimp [y]; exact_mod_cast hm i

end ExpRel
