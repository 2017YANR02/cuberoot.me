import ExpRel.HeightExample
import ExpRel.HeightWidth
import ExpRel.Reset

/-! # The five-row reset at the real third super-root of two

The same root requires two simultaneous arguments, yet also occurs in
a five-argument height system with one coefficient equal to two.
-/

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

/-- The two independent arguments are u = log x and v = x log x, with
x^(x^x) = 2. The middle row in the longer system returns to u. -/
theorem super_root_counterexample (A : Realization) :
    ∃ r : ℝ, 0 < r ∧ r < Real.log 2 ∧ Real.exp r ^ (Real.exp r ^ Real.exp r) = (2 : ℝ) ∧
      (let u := (r : ℂ)
       let v := u * Complex.exp u
       let Y := (Real.log 2 : ℂ)
       let t := ![u, v, Y, u, v]
       let c := ![(1 : ℂ), 1, 2, 1, 1]
       AlgebraicIndependent (tower 2) ![u, v] ∧
       Transcendental (tower 2) (Complex.exp u) ∧ Complex.exp u ∈ tower 3 ∧
       (∀ i, u * Complex.exp (t i) =
         c i * (if finRotate 5 i = 0 then Y else t (finRotate 5 i))) ∧
       Step (tower 2) ((tower 2).adjoinSet (Set.range t)).acl t ∧
       (tower 2).adjoinSet (Set.range t) = (tower 2).adjoinSet (Set.range ![u, v])) := by
  obtain ⟨r, hr, hr₂, he, hirr⟩ := height_example A
  refine ⟨r, hr, hr₂, ?_, ?_⟩
  · rw [Real.rpow_def_of_pos (Real.exp_pos r), Real.rpow_def_of_pos (Real.exp_pos r),
      Real.log_exp, he, Real.exp_log (by norm_num)]
  intro u v Y t c
  have hu : u ≠ 0 := Complex.ofReal_ne_zero.mpr hr.ne'
  have hv : v ≠ 0 := mul_ne_zero hu (Complex.exp_ne_zero _)
  have hY : Y ≠ 0 := Complex.ofReal_ne_zero.mpr (hr.trans hr₂).ne'
  have heY : Complex.exp Y = 2 := by
    rw [show Y = (Real.log 2 : ℂ) from rfl, ← Complex.ofReal_exp, Real.exp_log (by norm_num)]
    norm_num
  have hvY : u * Complex.exp v = Y := by
    dsimp only [v, u, Y]
    rw [← Complex.ofReal_exp, ← Complex.ofReal_mul, ← Complex.ofReal_exp,
      ← Complex.ofReal_mul, he]
  have hy : IsAlgebraic ℚ (Complex.exp Y) := by
    rw [heY]
    simpa using (isAlgebraic_natCast (R := ℚ) 2 : IsAlgebraic ℚ ((2 : ℕ) : ℂ))
  have hnt : ∀ k : ℕ, 0 < k → Complex.exp Y ^ k ≠ 1 := by
    intro k hk
    rw [heY]
    exact_mod_cast (one_lt_pow₀ (show 1 < (2 : ℕ) by decide) hk.ne').ne'
  have hir : ∀ q : ℚ, Complex.exp u ≠ (q : ℂ) := by
    simpa only [u, Complex.ofReal_exp] using hirr
  -- The initial two rows form a height block of exact simultaneous width two.
  have h2 : ∀ i : Fin 2, u * Complex.exp (![u, v] i) =
      if finRotate 2 i = 0 then Y else ![u, v] (finRotate 2 i) := by
    intro i
    fin_cases i <;> norm_num [finRotate_apply, hvY]
    rfl
  obtain ⟨hai, _, htr, hmem⟩ := height_width (m := 2) (t := ![u, v]) A (by decide) hy
    (.inl (by simpa using hnt 1 (by decide)))
    (by intro i; fin_cases i <;> simp [hu, hv]) (by simpa using hir) (by simpa using h2)
  -- The endpoint is already available using a single logarithm.
  have s := Step.of_controlled (t := fun _ : Fin 1 => Y) A bot_rigid
    (fun D _ _ _ => deriv_zero_of_isAlgebraic D hy)
  have hYK : Y ∈ tower 2 := (Built.base.step (show 1 < 2 by decide) s).le_tower (s.mem 0)
  have heYK : Complex.exp Y ∈ tower 2 := by rw [heY]; exact (tower 2).natCast_mem 2
  obtain ⟨hm, hf⟩ := reset_block hYK heYK hu hv hY (show u * Complex.exp u = v from rfl) hvY
  refine ⟨hai, htr, hmem, ?_, Step.of_controlled A (tower_rigid 2) hm.controlled, hf⟩
  have h := reset_equations (show u * Complex.exp u = v from rfl) hvY
  rw [heY] at h
  exact h

end ExpRel
