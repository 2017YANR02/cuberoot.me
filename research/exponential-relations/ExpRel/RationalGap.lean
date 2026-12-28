import Mathlib

/-! # A height obstruction for powers of rational numbers -/

namespace ExpRel

/-- A nonzero rational N-th power represented with both entries smaller
than N in absolute value must have base 1 or −1. The representation u/v
need not be reduced. -/
theorem rational_gap {r : ℚ} {N : ℕ} {u v : ℤ} (hr : r ≠ 0) (hv : v ≠ 0)
    (huN : u.natAbs < N) (hvN : v.natAbs < N)
    (eq : r ^ N = (u : ℚ) / (v : ℚ)) : r = 1 ∨ r = -1 := by
  rw [← Rat.divInt_eq_div] at eq
  have hu := Rat.mk_num_ne_zero_of_ne_zero (pow_ne_zero N hr) eq
  have hnum := (Int.natAbs_le_of_dvd_ne_zero (Rat.num_dvd u hv) hu).trans_lt huN
  have hden := (Int.natAbs_le_of_dvd_ne_zero (Rat.den_dvd u v) hv).trans_lt hvN
  rw [← eq, Rat.num_pow, Int.natAbs_pow] at hnum
  rw [← eq, Rat.den_pow, Int.natAbs_natCast] at hden
  have small {a : ℕ} (ha : 0 < a) (hp : a ^ N < N) : a = 1 := by
    by_contra he
    have h2 : 2 ≤ a := by omega
    exact (show N < 2 ^ N from Nat.lt_two_pow_self).not_ge ((Nat.pow_le_pow_left h2 N).trans hp.le)
  have hn := small (Int.natAbs_pos.mpr (Rat.num_ne_zero.mpr hr)) hnum
  have hd := small r.den_pos hden
  have hs : r.num = 1 ∨ r.num = -1 := by omega
  rcases hs with hs | hs <;> rw [← r.num_div_den, hd, hs] <;> norm_num

end ExpRel
