import Mathlib

/-! # The mixed-sign case for a cycle of rational values -/

namespace ExpRel

/-- If the integer exponents straddle zero, the distance between their
extremes exceeds the magnitude of every successor exponent. The rational
power gap then restricts the cycle to at most two distinct values. -/
theorem mixed_sign_impossible {n : ℕ} [NeZero n] {d r : ℚ} {a : Fin n → ℤ} {x : Fin n → ℚ}
    (gap : ∀ {r : ℚ} {N : ℕ} {u v : ℤ}, r ≠ 0 → v ≠ 0 → u.natAbs < N → v.natAbs < N →
      r ^ N = (u : ℚ) / (v : ℚ) → r = 1 ∨ r = -1)
    (hn : 3 ≤ n) (hi : Function.Injective x) (hx : ∀ i, x i ≠ 0)
    (hd : 0 < d) (hr : r ≠ 0) (ha : ∀ i, x i = d * (a i : ℚ))
    (eq : ∀ i, x (finRotate n i) = r ^ a i)
    (hp : ∃ i, 0 < x i) (hm : ∃ i, x i < 0) : False := by
  obtain ⟨i, _, hmin⟩ := Finset.exists_min_image Finset.univ a Finset.univ_nonempty
  obtain ⟨j, _, hmax⟩ := Finset.exists_max_image Finset.univ a Finset.univ_nonempty
  obtain ⟨p, hp⟩ := hp
  obtain ⟨q, hq⟩ := hm
  rw [ha p] at hp
  rw [ha q] at hq
  have hpos : 0 < a j := lt_of_lt_of_le
    (by exact_mod_cast pos_of_mul_pos_right hp hd.le) (hmax p (Finset.mem_univ p))
  have hneg : a i < 0 := lt_of_le_of_lt (hmin q (Finset.mem_univ q))
    (by exact_mod_cast neg_of_mul_neg_right hq hd.le)
  let N := (a j - a i).toNat
  have hN : (N : ℤ) = a j - a i := Int.toNat_of_nonneg (by omega)
  have small (k : Fin n) : (a k).natAbs < N := by
    have := hmax k (Finset.mem_univ k)
    have := hmin k (Finset.mem_univ k)
    omega
  have nz (k : Fin n) : a k ≠ 0 := by
    intro he
    exact hx k (by rw [ha, he, Int.cast_zero, mul_zero])
  have ratio : r ^ N = (a (finRotate n j) : ℚ) / (a (finRotate n i) : ℚ) := by
    rw [← zpow_natCast, hN, zpow_sub₀ hr, ← eq, ← eq, ha, ha, mul_div_mul_left _ _ hd.ne']
  have sign := gap hr (nz _) (small _) (small _) ratio
  have hs : Finset.univ.image x ⊆ ({1, -1} : Finset ℚ) := by
    intro y hy
    obtain ⟨k, _, rfl⟩ := Finset.mem_image.mp hy
    obtain ⟨l, rfl⟩ := (finRotate n).surjective k
    rw [eq]
    rcases sign with rfl | rfl
    · simp
    · rw [neg_one_zpow_eq_ite]
      split <;> simp
  have hc := Finset.card_le_card hs
  rw [Finset.card_image_of_injective _ hi, Finset.card_univ, Fintype.card_fin,
    show ({1, -1} : Finset ℚ).card = 2 by decide] at hc
  omega

end ExpRel
