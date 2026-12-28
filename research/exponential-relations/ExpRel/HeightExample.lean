import ExpRel.Basic

/-! # A real third super-root of two

For x = exp u, the equation x^(x^x) = 2 reads u exp(u exp u) = log 2.
The real intermediate value theorem supplies a root. The discrepancy
theorem rules out a rational base at every root in the indicated interval.
-/

namespace ExpRel
open OAI.NumberTheory.Transcendence.FieldDerivation

private theorem clear_positive_power {q : ℚ} (hq : 0 < q) (a : ℝ) :
    Real.exp ((q : ℝ) * a) ^ q.den = Real.exp a ^ q.num.toNat := by
  have heq : (q.den : ℝ) * q = q.num := by
    exact_mod_cast Rat.den_mul_eq_num q
  rw [← Real.exp_nat_mul, ← Real.exp_nat_mul, ← mul_assoc, heq,
    ← Int.cast_natCast, Int.toNat_of_nonneg (Rat.num_pos.mpr hq).le]

/-- Rational linear dependence of two logarithms of algebraic numbers
when one is an algebraic multiple of the other. -/
private theorem log_ratio (A : Realization) {a b c : ℂ}
    (ha : IsAlgebraic ℚ (Complex.exp a)) (hb : IsAlgebraic ℚ (Complex.exp b))
    (hc : IsAlgebraic ℚ c) (hn : c ≠ 0) (he : a * c = b) :
    ∃ q : ℚ, (q : ℂ) * b = a := by
  have hs : a ∈ Submodule.span ℚ ({b} : Set ℂ) := by
    refine (Subspace.forall_mem_dualAnnihilator_apply_eq_zero_iff _ _).mp fun f hf => ?_
    have hz := (Submodule.mem_dualAnnihilator _).mp hf b
      (Submodule.mem_span_singleton_self b)
    obtain ⟨D, hD⟩ := A ((algebraMap ℚ ℂ).toAddMonoidHom.comp f.toAddMonoidHom)
    have logRule (t : ℂ) (ht : IsAlgebraic ℚ (Complex.exp t)) :
        D t = algebraMap ℚ ℂ (f t) := by
      have hd := hD t
      rw [defect, deriv_zero_of_isAlgebraic D ht, zero_div, sub_zero] at hd
      exact hd
    have h := congrArg D he
    rw [D.leibniz, deriv_zero_of_isAlgebraic D hc, smul_zero, zero_add, smul_eq_mul,
      logRule a ha, logRule b hb, hz, map_zero] at h
    exact (map_eq_zero_iff _ (algebraMap ℚ ℂ).injective).mp ((mul_eq_zero.mp h).resolve_left hn)
  obtain ⟨q, hq⟩ := Submodule.mem_span_singleton.mp hs
  exact ⟨q, by simpa only [Rat.smul_def] using hq⟩

/-- A rational power of two strictly between one and two is irrational. -/
theorem no_integer_between {q r : ℚ} {u : ℝ} (hu : 0 < u) (h₂ : u < Real.log 2)
    (hx : Real.exp u = q) (hru : (r : ℝ) * Real.log 2 = u) : False := by
  have hlo : (1 : ℝ) < q := by
    rw [← hx, ← Real.exp_zero]
    exact Real.exp_lt_exp.mpr hu
  have hhi : (q : ℝ) < 2 := by
    rw [← hx]
    exact (Real.exp_lt_exp.mpr h₂).trans_eq (Real.exp_log (by norm_num))
  have hrpos : 0 < r := by
    have hlog : 0 < Real.log 2 := hu.trans h₂
    have hpos : 0 < (r : ℝ) := pos_of_mul_pos_left (hu.trans_eq hru.symm) hlog.le
    exact_mod_cast hpos
  have hpow : q ^ r.den = (2 : ℚ) ^ r.num.toNat := by
    have h := clear_positive_power hrpos (Real.log 2)
    rw [hru, hx, Real.exp_log (by norm_num)] at h
    exact_mod_cast h
  have hi : IsIntegral ℤ (q ^ r.den) := by
    rw [hpow]
    apply IsIntegral.pow
    simpa using (isIntegral_algebraMap (R := ℤ) (x := 2) (A := ℚ))
  obtain ⟨j, hj⟩ := IsIntegrallyClosed.exists_algebraMap_eq_of_isIntegral_pow r.den_pos hi
  have hjq : (j : ℚ) = q := by simpa using hj
  rw [← hjq, Rat.cast_intCast] at hlo hhi
  have hjlo : 1 < j := by exact_mod_cast hlo
  have hjhi : j < 2 := by exact_mod_cast hhi
  omega

/-- No rational base x in (1,2) has x^(x^x) = 2. -/
theorem height_two_irrational (A : Realization) {u : ℝ}
    (hu : 0 < u) (h₂ : u < Real.log 2)
    (he : u * Real.exp (u * Real.exp u) = Real.log 2) :
    ∀ q : ℚ, (Real.exp u : ℂ) ≠ (q : ℂ) := by
  intro q hq
  have hx : Real.exp u = q :=
    Complex.ofReal_injective (hq.trans (Complex.ofReal_ratCast q).symm)
  have hqpos : 0 < q := by
    exact_mod_cast (show 0 < (q : ℝ) by rw [← hx]; exact Real.exp_pos _)
  have ha : IsAlgebraic ℚ (Complex.exp (u : ℂ)) := by
    rw [← Complex.ofReal_exp, hq]
    exact isAlgebraic_ratCast _ _
  have hb : IsAlgebraic ℚ (Complex.exp (Real.log 2 : ℂ)) := by
    rw [← Complex.ofReal_exp, Real.exp_log (by norm_num)]
    simpa using (isAlgebraic_natCast (R := ℚ) 2 : IsAlgebraic ℚ ((2 : ℕ) : ℂ))
  have hc : IsAlgebraic ℚ (Real.exp (u * Real.exp u) : ℂ) := by
    apply IsAlgebraic.of_pow q.den_pos
    rw [← Complex.ofReal_pow, hx, mul_comm u, clear_positive_power hqpos,
      Complex.ofReal_pow, hq]
    exact (isAlgebraic_ratCast ℚ q).pow _
  obtain ⟨r, hr⟩ := log_ratio A ha hb hc (by exact_mod_cast (Real.exp_pos _).ne')
    (by rw [← Complex.ofReal_mul, he])
  have hru : (r : ℝ) * Real.log 2 = u := by
    apply Complex.ofReal_injective
    rw [Complex.ofReal_mul, Complex.ofReal_ratCast, hr]
  exact no_integer_between hu h₂ hx hru

/-- A positive real third super-root of 2 with irrational base. -/
theorem height_example (A : Realization) :
    ∃ u : ℝ, 0 < u ∧ u < Real.log 2 ∧ u * Real.exp (u * Real.exp u) = Real.log 2 ∧
      ∀ q : ℚ, (Real.exp u : ℂ) ≠ (q : ℂ) := by
  let F : ℝ → ℝ := fun u => u * Real.exp (u * Real.exp u)
  have hp : 0 < Real.log 2 := Real.log_pos (by norm_num)
  have h0 : F 0 < Real.log 2 := by simpa [F] using hp
  have h₂ : Real.log 2 < F (Real.log 2) :=
    lt_mul_of_one_lt_right hp (Real.one_lt_exp_iff.mpr (mul_pos hp (Real.exp_pos _)))
  obtain ⟨u, ⟨hu, hv⟩, he⟩ := intermediate_value_Ioo hp.le
    (show ContinuousOn F _ by unfold F; fun_prop)
    (show Real.log 2 ∈ Set.Ioo (F 0) (F (Real.log 2)) from ⟨h0, h₂⟩)
  exact ⟨u, hu, hv, he, height_two_irrational A hu hv he⟩

end ExpRel
