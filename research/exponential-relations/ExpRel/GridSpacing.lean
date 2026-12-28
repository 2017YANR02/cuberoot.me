import Mathlib

/-! # Primitive spacing of a finite family of integer labels -/

namespace ExpRel

open Submodule.IsPrincipal

/-- Translate the minimum to zero and divide by the positive generator of
the ideal of differences. The resulting indices generate the unit ideal,
even when no two labels differ by a single step. -/
theorem grid_spacing {n : ℕ} [NeZero n] {a : Fin n → ℤ}
    (hp : ∃ i, 0 < a i) (hm : ∃ i, a i < 0) :
    ∃ (lo hi : Fin n) (g N : ℕ) (k : Fin n → ℕ), 0 < g ∧ a lo < 0 ∧ 0 < a hi ∧
      k lo = 0 ∧ k hi = N ∧ (∀ i, k i ≤ N) ∧ (∀ i, a i = a lo + (g : ℤ) * (k i : ℤ)) ∧
      (1 : ℤ) ∈ Submodule.span ℤ (Set.range (fun i => (k i : ℤ))) := by
  obtain ⟨lo, _, hlo⟩ := Finset.exists_min_image Finset.univ a Finset.univ_nonempty
  obtain ⟨hi, _, hhi⟩ := Finset.exists_max_image Finset.univ a Finset.univ_nonempty
  obtain ⟨p, hp⟩ := hp
  obtain ⟨m, hm⟩ := hm
  have neg := lt_of_le_of_lt (hlo m (Finset.mem_univ m)) hm
  have pos := lt_of_lt_of_le hp (hhi p (Finset.mem_univ p))
  let I : Ideal ℤ := Ideal.span (Set.range fun i => a i - a lo)
  let g := (generator I).natAbs
  have mem (z : ℤ) : z ∈ I ↔ (g : ℤ) ∣ z :=
    (mem_iff_generator_dvd I).trans Int.natAbs_dvd.symm
  have dv (i : Fin n) : (g : ℤ) ∣ a i - a lo :=
    (mem _).mp (Ideal.subset_span ⟨i, rfl⟩)
  have hg : 0 < (g : ℤ) := by
    have h := dv hi
    by_contra! hle
    rw [show (g : ℤ) = 0 by omega, zero_dvd_iff] at h
    omega
  choose f hf using dv
  let k (i : Fin n) := (f i).toNat
  have eq (i : Fin n) : a i - a lo = (g : ℤ) * k i := by
    have h : 0 ≤ (g : ℤ) * f i := (hf i) ▸ sub_nonneg.mpr (hlo i (Finset.mem_univ i))
    exact (hf i).trans (by rw [show (k i : ℤ) = f i from
      Int.toNat_of_nonneg (nonneg_of_mul_nonneg_right h hg)])
  refine ⟨lo, hi, g, k hi, k, by omega, neg, pos, ?_, rfl, ?_, ?_, ?_⟩
  · have h := eq lo
    rw [sub_self, eq_comm, mul_eq_zero] at h
    exact_mod_cast h.resolve_left hg.ne'
  · intro i
    have h := sub_le_sub_right (hhi i (Finset.mem_univ i)) (a lo)
    rw [eq, eq] at h
    exact_mod_cast le_of_mul_le_mul_left h hg
  · intro i
    rw [← eq]
    omega
  · let K := Submodule.span ℤ (Set.range fun i => (k i : ℤ))
    have hI : I ≤ K.map (LinearMap.mul ℤ ℤ (g : ℤ)) := by
      apply Submodule.span_le.mpr
      rintro _ ⟨i, rfl⟩
      exact ⟨k i, Submodule.subset_span ⟨i, rfl⟩, (eq i).symm⟩
    obtain ⟨c, hc, he⟩ := hI ((mem _).mpr (dvd_refl (g : ℤ)))
    have h : c = 1 := mul_left_cancel₀ hg.ne' (he.trans (mul_one _).symm)
    exact h ▸ hc

end ExpRel
