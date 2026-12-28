import Mathlib

/-! # An order obstruction for all-real exponential cycles -/

namespace ExpRel

/-- In a real cycle of length at least three the signs cannot all agree.
The absolute values would form a cycle of a monotone or antitone real map. -/
theorem same_sign_real_impossible {n : ℕ} [NeZero n] {b : ℂ} {x : Fin n → ℝ}
    (hn : 3 ≤ n) (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ))
    (hs : (∀ i, 0 < x i) ∨ (∀ i, x i < 0)) : False := by
  have norm_rule (i : Fin n) : |x (finRotate n i)| = Real.exp (b.re * x i) := by
    have h := congrArg (fun z : ℂ => ‖z‖) (eq i).symm
    simpa only [Complex.norm_real, Real.norm_eq_abs, Complex.norm_exp, Complex.mul_re,
      Complex.ofReal_re, Complex.ofReal_im, mul_zero, sub_zero] using h
  have real_cycle : ∃ (c : ℝ) (u : Fin n → ℝ), Function.Injective u ∧
      ∀ i, u (finRotate n i) = Real.exp (c * u i) := by
    rcases hs with hp | hm
    · exact ⟨b.re, x, hi, fun i => by rw [← norm_rule i, abs_of_pos (hp _)]⟩
    · refine ⟨-b.re, fun i => -x i, fun _ _ e => hi (neg_inj.mp e), fun i => ?_⟩
      rw [neg_mul_neg, ← norm_rule i, abs_of_neg (hm _)]
  obtain ⟨c, u, hu, rule⟩ := real_cycle
  let f := finRotate n
  have twice (i j : Fin n) (h : u i ≤ u j) : u (f (f i)) ≤ u (f (f j)) := by
    dsimp only [f]
    rw [rule, rule, rule, rule, Real.exp_le_exp]
    rcases le_total 0 c with hc | hc
    · exact mul_le_mul_of_nonneg_left
        (Real.exp_le_exp.mpr (mul_le_mul_of_nonneg_left h hc)) hc
    · exact mul_le_mul_of_nonpos_left
        (Real.exp_le_exp.mpr (mul_le_mul_of_nonpos_left h hc)) hc
  -- The square is order-preserving and onto, so it fixes the unique maximum.
  obtain ⟨i, _, hmax⟩ := Finset.exists_max_image .univ u Finset.univ_nonempty
  obtain ⟨j, hj⟩ := (f.surjective.comp f.surjective) i
  have hle := twice j i (hmax j (Finset.mem_univ _))
  rw [Function.comp_apply] at hj
  rw [hj] at hle
  have hfix := hu (le_antisymm (hmax (f (f i)) (Finset.mem_univ _)) hle)
  dsimp only [f] at hfix
  rw [finRotate_apply, finRotate_apply, add_assoc] at hfix
  have he : (1 : Fin n) + 1 = 0 := add_left_cancel (hfix.trans (add_zero i).symm)
  have hv := congrArg Fin.val he
  rw [Fin.val_add, Fin.val_one', Nat.mod_eq_of_lt (show 1 < n by omega),
    Nat.mod_eq_of_lt (show 1 + 1 < n by omega), Fin.val_zero] at hv
  omega

/-- An all-real cycle of length at least three requires a nonreal parameter,
has no zero coordinate, and meets both open half-lines. -/
theorem real_mixed {n : ℕ} [NeZero n] {b : ℂ} {x : Fin n → ℝ}
    (hn : 3 ≤ n) (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) :
    b.im ≠ 0 ∧ (∀ i, x i ≠ 0) ∧ (∃ i, 0 < x i) ∧ (∃ i, x i < 0) := by
  have nz (i : Fin n) : x i ≠ 0 := by
    obtain ⟨j, rfl⟩ := (finRotate n).surjective i
    intro he
    apply Complex.exp_ne_zero (b * (x j : ℂ))
    rw [eq j, he, Complex.ofReal_zero]
  have neg : ∃ i, x i < 0 := by
    by_contra! h
    exact same_sign_real_impossible hn hi eq (.inl fun i => lt_of_le_of_ne (h i) (nz i).symm)
  have pos : ∃ i, 0 < x i := by
    by_contra! h
    exact same_sign_real_impossible hn hi eq (.inr fun i => lt_of_le_of_ne (h i) (nz i))
  refine ⟨?_, nz, pos, neg⟩
  intro him
  have hb : b = (b.re : ℂ) := Complex.ext rfl him
  obtain ⟨i, hneg⟩ := neg
  obtain ⟨j, rfl⟩ := (finRotate n).surjective i
  have e := eq j
  rw [hb, ← Complex.ofReal_mul, ← Complex.ofReal_exp] at e
  rw [← Complex.ofReal_injective e] at hneg
  exact (Real.exp_pos _).not_gt hneg

end ExpRel
