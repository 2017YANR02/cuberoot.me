import Mathlib

/-! # Rational ratios of signed geometric progressions

The exponents generate the unit ideal, so the ratio is a product of
integral powers of rational numbers. Both signs occur among the labels.
At least three distinct labels rule out the ratio −1.
-/

namespace ExpRel

private theorem powers_on_span {n : ℕ} {k : Fin n → ℕ} {z : ℂ}
    (hz : z ≠ 0) (h : ∀ i, ∃ r : ℚ, z ^ k i = (r : ℂ))
    {d : ℤ} (hd : d ∈ Submodule.span ℤ (Set.range fun i => (k i : ℤ))) :
    ∃ r : ℚ, z ^ d = (r : ℂ) := by
  induction hd using Submodule.span_induction with
  | mem y hy =>
    obtain ⟨i, rfl⟩ := hy
    simpa only [zpow_natCast] using h i
  | zero => exact ⟨1, by simp⟩
  | add y w _ _ hy hw =>
    obtain ⟨r, hr⟩ := hy
    obtain ⟨s, hs⟩ := hw
    exact ⟨r * s, by rw [zpow_add₀ hz, hr, hs, Rat.cast_mul]⟩
  | smul a y _ hy =>
    obtain ⟨r, hr⟩ := hy
    refine ⟨r ^ a, ?_⟩
    rw [zsmul_eq_mul, Int.cast_id, mul_comm a, zpow_mul, hr, Rat.cast_zpow]

private theorem minus_one_impossible {n : ℕ} [NeZero n] {a : Fin n → ℤ} {k : Fin n → ℕ}
    {w : ℚ} (hin : Function.Injective a) (hn : 3 ≤ n)
    (h : ∀ i, (a (finRotate n i) : ℚ) = w * (-1 : ℚ) ^ k i) : False := by
  have red (m : ℕ) : (-1 : ℚ) ^ m = (-1 : ℚ) ^ (m % 2) := by
    conv_lhs => rw [← Nat.mod_add_div m 2, pow_add, pow_mul]
    norm_num
  let f : Fin n → Fin 2 := fun i => ⟨k i % 2, Nat.mod_lt _ (by decide)⟩
  have hf : Function.Injective f := by
    intro i j hij
    have hk : k i % 2 = k j % 2 := congrArg Fin.val hij
    apply (finRotate n).injective
    apply hin
    apply Int.cast_injective (α := ℚ)
    rw [h i, h j, red (k i), red (k j), hk]
  have h2 := Fintype.card_le_of_injective f hf
  rw [Fintype.card_fin, Fintype.card_fin] at h2
  omega

/-- Normalize the common ratio to a reduced fraction with negative sign,
and clear its denominators in every row of the progression. -/
theorem grid_ratio {n : ℕ} [NeZero n] {a : Fin n → ℤ} {k : Fin n → ℕ} {z c : ℂ}
    (lo : Fin n) (hz : z ≠ 0) (hc : c ≠ 0)
    (steps : (1 : ℤ) ∈ Submodule.span ℤ (Set.range (fun i => (k i : ℤ))))
    (eq : ∀ i, (a (finRotate n i) : ℂ) = c * z ^ k i)
    (start : k lo = 0) (hp : ∃ i, 0 < a i) (hm : ∃ i, a i < 0)
    (hin : Function.Injective a) (hn : 3 ≤ n) :
    ∃ p q : ℕ, 0 < p ∧ 0 < q ∧ Nat.Coprime p q ∧ p ≠ q ∧
      ∀ i, a (finRotate n i) * (q : ℤ) ^ k i = a (finRotate n lo) * (-(p : ℤ)) ^ k i := by
  have hc0 : (a (finRotate n lo) : ℂ) = c := by rw [eq lo, start, pow_zero, mul_one]
  have hpow (i) : ∃ r : ℚ, z ^ k i = (r : ℂ) := by
    refine ⟨(a (finRotate n i) : ℚ) / (a (finRotate n lo) : ℚ), ?_⟩
    rw [Rat.cast_div, Rat.cast_intCast, Rat.cast_intCast, hc0, eq i]
    exact (mul_div_cancel_left₀ _ hc).symm
  obtain ⟨r, hr⟩ := powers_on_span hz hpow steps
  rw [zpow_one] at hr
  have rule (i) : (a (finRotate n i) : ℚ) = (a (finRotate n lo) : ℚ) * r ^ k i := by
    apply Rat.cast_injective (α := ℂ)
    rw [Rat.cast_intCast, Rat.cast_mul, Rat.cast_intCast, hc0, Rat.cast_pow, ← hr, eq i]
  have hneg : r < 0 := by
    by_contra! hnneg
    obtain ⟨u, hu⟩ := hp
    obtain ⟨v, hv⟩ := hm
    obtain ⟨i, rfl⟩ := (finRotate n).surjective u
    obtain ⟨j, rfl⟩ := (finRotate n).surjective v
    rcases le_total 0 (a (finRotate n lo) : ℚ) with hc' | hc'
    · have hv' : (a (finRotate n j) : ℚ) < 0 := by exact_mod_cast hv
      rw [rule j] at hv'
      exact hv'.not_ge (mul_nonneg hc' (pow_nonneg hnneg _))
    · have hu' : 0 < (a (finRotate n i) : ℚ) := by exact_mod_cast hu
      rw [rule i] at hu'
      exact hu'.not_ge (mul_nonpos_of_nonpos_of_nonneg hc' (pow_nonneg hnneg _))
  let s := -r
  have hs : 0 < s := neg_pos.mpr hneg
  have hsnum : 0 < s.num := Rat.num_pos.mpr hs
  have hrform : r = -(s.num.natAbs : ℚ) / (s.den : ℚ) := by
    have hpq : (s.num.natAbs : ℤ) = s.num := by omega
    rw [← Int.cast_natCast, hpq, neg_div, Rat.num_div_den, show s = -r from rfl, neg_neg]
  have hd : (s.den : ℚ) ≠ 0 := by exact_mod_cast s.den_pos.ne'
  refine ⟨s.num.natAbs, s.den, Int.natAbs_pos.mpr hsnum.ne', s.den_pos, s.reduced, ?_, ?_⟩
  · intro he
    have heq : r = -1 := by rw [hrform, he, neg_div, div_self hd]
    apply minus_one_impossible (k := k) (w := (a (finRotate n lo) : ℚ)) hin hn
    intro i
    rw [rule i, heq]
  · intro i
    suffices (a (finRotate n i) : ℚ) * (s.den : ℚ) ^ k i =
        (a (finRotate n lo) : ℚ) * (-(s.num.natAbs : ℚ)) ^ k i by exact_mod_cast this
    rw [rule i, hrform, div_pow, mul_assoc, div_mul_cancel₀ _ (pow_ne_zero _ hd)]

end ExpRel
