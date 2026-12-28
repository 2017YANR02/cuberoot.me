import Mathlib
import ExpRel.HeightWidth
import ExpRel.HeightExample

/-! # Real super-roots of two at every height

The intermediate value theorem supplies each base. A rational candidate
would make the logarithm of the base a rational multiple of log 2.
-/

noncomputable section

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

/-- A right-associated real power tower, with the empty tower equal to one. -/
def powerTower (x : ℝ) : ℕ → ℝ
  | 0 => 1
  | n+1 => x ^ powerTower x n

private theorem powerTower_pos {x : ℝ} (hx : 0 < x) (n : ℕ) : 0 < powerTower x n := by
  cases n with
  | zero => exact zero_lt_one
  | succ n => exact Real.rpow_pos_of_pos hx _

private theorem powerTower_continuous (n : ℕ) :
    ContinuousOn (fun x => powerTower x n) (Set.Icc 1 2) := by
  induction n with
  | zero => exact continuousOn_const
  | succ n ih =>
    exact continuousOn_id.rpow ih fun _ h => .inl (zero_lt_one.trans_le h.1).ne'

/-- For each height m+1 under consideration there is a real base in (1,2). -/
theorem exists_real_height {m : ℕ} (hm : 2 ≤ m) :
    ∃ x : ℝ, 1 < x ∧ x < 2 ∧ powerTower x (m+1) = 2 := by
  have h1 : powerTower 1 (m+1) < 2 := by rw [powerTower, Real.one_rpow]; norm_num
  have h2 : 2 < powerTower 2 (m+1) := by
    rw [powerTower]
    apply Real.self_lt_rpow_of_one_lt (by norm_num)
    obtain ⟨k, rfl⟩ := Nat.exists_eq_succ_of_ne_zero (show m ≠ 0 by omega)
    rw [powerTower]
    exact Real.one_lt_rpow (by norm_num) (powerTower_pos (by norm_num) k)
  obtain ⟨x, ⟨hx, hx2⟩, he⟩ := intermediate_value_Ioo (by norm_num : (1 : ℝ) ≤ 2)
    (powerTower_continuous (m+1)) (show (2 : ℝ) ∈ Set.Ioo _ _ from ⟨h1, h2⟩)
  exact ⟨x, hx, hx2, he⟩

/-- A coordinate with algebraic exponential lies on the rational line through
the endpoint. This uses surjectivity of the velocity transform. -/
private theorem rational_line {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ} {Y : ℂ}
    (A : Realization) (s : Step ⊥ K (fun _ : Fin 1 => Y))
    (h : Monomial K t (heightMap m)) (i : Fin m)
    (halg : IsAlgebraic ℚ (Complex.exp (t i))) :
    ∃ r : ℚ, (r : ℂ) * Y = t i := by
  have hm : t i ∈ Submodule.span ℚ ({Y} : Set ℂ) := by
    by_contra ho
    obtain ⟨v, hv, hn⟩ := active_over_log A s h.controlled i ho
    obtain ⟨w, hw, hM⟩ := h.backward A (s.rigid bot_rigid) v hv
    obtain ⟨D, hD, hd⟩ := mem_velocities.mp hw
    have hl := h.law D hD
    simp_rw [hd] at hl
    apply hn
    have hz : D (Complex.exp (t i)) / Complex.exp (t i) = v i :=
      congrFun (hl.trans hM) i
    rw [← hz, deriv_zero_of_isAlgebraic D halg, zero_div]
  obtain ⟨r, hr⟩ := Submodule.mem_span_singleton.mp hm
  exact ⟨r, by simpa only [Rat.smul_def] using hr⟩

/-- Convert a real tower to a finite block of complex exponential arguments. -/
private theorem height_equations {m : ℕ} [NeZero m] (hm : 2 ≤ m) {x : ℝ} (hx : 0 < x)
    (he : powerTower x (m+1) = 2) :
    let t := fun i : Fin m => ((Real.log x * powerTower x i.val : ℝ) : ℂ)
    ∀ i, t 0 * Complex.exp (t i) =
      if finRotate m i = 0 then (Real.log 2 : ℂ) else t (finRotate m i) := by
  intro t i
  have h0 : t 0 = (Real.log x : ℂ) := by simp [t, powerTower]
  have hs : Complex.exp (t i) = (powerTower x (i.val+1) : ℂ) := by
    dsimp only [t]
    rw [← Complex.ofReal_exp, powerTower, Real.rpow_def_of_pos hx]
  have hr : (finRotate m i).val = (i.val + 1) % m := by
    rw [finRotate_apply, Fin.val_add, Fin.val_one', Nat.mod_eq_of_lt (show 1 < m from hm)]
  rw [h0, hs, ← Complex.ofReal_mul]
  rcases (show i.val + 1 ≤ m from Nat.succ_le_of_lt i.isLt).eq_or_lt with h | h
  · rw [h, Nat.mod_self] at hr
    have hz : finRotate m i = 0 := Fin.ext hr
    rw [ite_eq_left hz, h, ← he, powerTower, Real.log_rpow hx, mul_comm]
  · rw [Nat.mod_eq_of_lt h] at hr
    have hn : finRotate m i ≠ 0 := Fin.ne_of_val_ne (by rw [hr, Fin.val_zero]; omega)
    rw [ite_eq_right hn]
    dsimp only [t]
    rw [hr]

/-- Every real base in (1,2) with height-(m+1) power tower equal to two
has exact simultaneous width m. -/
theorem real_heights (A : Realization) {m : ℕ} (hm : 2 ≤ m) (x : ℝ) (hx : 1 < x)
    (hx2 : x < 2) (he : powerTower x (m+1) = 2) :
    Transcendental (tower m) (x : ℂ) ∧ (x : ℂ) ∈ tower (m+1) := by
  let : NeZero m := ⟨by omega⟩
  let Y : ℂ := Real.log 2
  let t := fun i : Fin m => ((Real.log x * powerTower x i.val : ℝ) : ℂ)
  have hp := zero_lt_one.trans hx
  have hu := Real.log_pos hx
  have h0 : t 0 = (Real.log x : ℂ) := by simp [t, powerTower]
  have hb : Complex.exp (t 0) = (x : ℂ) := by
    rw [h0, ← Complex.ofReal_exp, Real.exp_log hp]
  have hy : Complex.exp Y = 2 := by
    dsimp only [Y]
    rw [← Complex.ofReal_exp, Real.exp_log (by norm_num)]
    norm_num
  have halg : IsAlgebraic ℚ (Complex.exp Y) := by
    rw [hy]
    simpa using (isAlgebraic_natCast (R := ℚ) 2 : IsAlgebraic ℚ ((2 : ℕ) : ℂ))
  have hnt (k : ℕ) (hk : 0 < k) : Complex.exp Y ^ k ≠ 1 := by
    rw [hy]
    exact_mod_cast (one_lt_pow₀ (show 1 < (2 : ℕ) by decide) hk.ne').ne'
  have ht (i : Fin m) : t i ≠ 0 :=
    Complex.ofReal_ne_zero.mpr (mul_pos hu (powerTower_pos hp i.val)).ne'
  have e := height_equations hm hp he
  have hir (q : ℚ) : Complex.exp (t 0) ≠ (q : ℂ) := by
    intro hq
    have s := Step.of_controlled (t := fun _ : Fin 1 => Y) A bot_rigid
      (fun D _ _ _ => deriv_zero_of_isAlgebraic D halg)
    have h := height_law (s.mem 0) ht e
    obtain ⟨r, hr⟩ := rational_line A s h 0 (by rw [hq]; exact isAlgebraic_ratCast _ _)
    apply no_integer_between (q := q) (r := r) hu (Real.log_lt_log hp hx2)
    · rw [Real.exp_log hp]
      exact Complex.ofReal_injective (hb.symm.trans (hq.trans (Complex.ofReal_ratCast q).symm))
    · apply Complex.ofReal_injective
      rw [Complex.ofReal_mul, Complex.ofReal_ratCast]
      exact hr.trans h0
  rw [← hb]
  exact (height_width A hm halg (.inl (by simpa using hnt 1 (by decide))) ht hir e).2.2

end ExpRel
