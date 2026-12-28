import ExpRel.Matching

/-! # Reading a longer height block along matched rows

Before a return to the anchor, each run of matched coordinates is followed
by one inactive coordinate. The last run ends at the last matched row,
so its missing gap is accounted for by adding one to the total length.
-/

namespace ExpRel

private theorem rotate_index {m : ℕ} [NeZero m] (j : Fin m) :
    (finRotate m j).val = (j.val + 1) % m := by
  rw [finRotate_apply, Fin.val_add, Fin.val_one', Nat.add_mod_mod]

/-- Matched rows repeat in groups of length `n + 1`, with the terminal gap
omitted. An injective supplying tuple permits only the first group. -/
theorem height_pattern {n m : ℕ} [NeZero n] [NeZero m] {K : Base}
    {z : Fin n → ℂ} {t : Fin m → ℂ}
    (start : Linked (z 0) (t 0))
    (row : ∀ {i : Fin n} {j : Fin m}, Linked (z i) (t j) →
      z i = t j ∧
      (finRotate n i ≠ 0 → finRotate m j ≠ 0 ∧ Linked (z (finRotate n i)) (t (finRotate m j))) ∧
      (finRotate n i = 0 → finRotate m j ≠ 0 → ¬ Active (velocities K t) (finRotate m j)))
    (gap : ∀ {j : Fin m}, ¬ Active (velocities K t) j →
      finRotate m j ≠ 0 ∧ Linked (z 0) (t (finRotate m j))) :
    (n + 1) ∣ (m + 1) ∧
    (∀ j : Fin m, ∀ i : Fin n, j.val % (n + 1) = i.val → t j = z i) ∧
    (∀ j : Fin m, j.val % (n + 1) = n → ¬ Active (velocities K t) j) ∧
    (Function.Injective t → n = m) := by
  have pattern (k : ℕ) (hk : k < m) :
      (∃ i : Fin n, k % (n + 1) = i.val ∧ Linked (z i) (t ⟨k, hk⟩)) ∨
      (k % (n + 1) = n ∧ ¬ Active (velocities K t) ⟨k, hk⟩) := by
    induction k with
    | zero => exact .inl ⟨0, Nat.zero_mod _, start⟩
    | succ k ih =>
      let j : Fin m := ⟨k, Nat.lt_of_succ_lt hk⟩
      have hj : finRotate m j = ⟨k + 1, hk⟩ := by
        apply Fin.ext
        rw [rotate_index, Nat.mod_eq_of_lt hk]
      have hne : finRotate m j ≠ 0 := by
        rw [hj]
        exact Fin.ne_of_val_ne (Nat.succ_ne_zero k)
      rcases ih j.isLt with ⟨i, hr, hlink⟩ | ⟨hr, hgap⟩
      · have hmod : (k + 1) % (n + 1) = i.val + 1 := by
          rw [← Nat.mod_add_mod, hr, Nat.mod_eq_of_lt (Nat.succ_lt_succ i.isLt)]
        by_cases hi : i.val + 1 < n
        · have hr' := (rotate_index i).trans (Nat.mod_eq_of_lt hi)
          have hnext : finRotate n i ≠ 0 := Fin.ne_of_val_ne (by rw [hr', Fin.val_zero]; omega)
          refine .inl ⟨finRotate n i, hmod.trans hr'.symm, ?_⟩
          rw [← hj]
          exact ((row hlink).2.1 hnext).2
        · have he : i.val + 1 = n := by omega
          have hlast : finRotate n i = 0 := Fin.ext (by rw [rotate_index, he, Nat.mod_self, Fin.val_zero])
          refine .inr ⟨hmod.trans he, ?_⟩
          rw [← hj]
          exact (row hlink).2.2 hlast hne
      · refine .inl ⟨0, ?_, ?_⟩
        · rw [← Nat.mod_add_mod, hr, Nat.mod_self, Fin.val_zero]
        · rw [← hj]
          exact (gap hgap).2
  -- The last position cannot be a gap or an interior matched row.
  have hend : m % (n + 1) = n := by
    obtain ⟨j, hj⟩ := (finRotate m).surjective 0
    have hm : m = j.val + 1 := by
      by_contra h
      have hlt : j.val + 1 < m := by omega
      have hv := rotate_index j
      rw [hj, Fin.val_zero, Nat.mod_eq_of_lt hlt] at hv
      omega
    rcases pattern j.val j.isLt with ⟨i, hr, hl⟩ | ⟨_, hg⟩
    · have hi : i.val + 1 = n := by
        by_contra h
        have hlt : i.val + 1 < n := by omega
        have hn : finRotate n i ≠ 0 :=
          Fin.ne_of_val_ne (by rw [rotate_index, Nat.mod_eq_of_lt hlt, Fin.val_zero]; omega)
        exact ((row hl).2.1 hn).1 hj
      rw [hm, ← Nat.mod_add_mod, hr, hi, Nat.mod_eq_of_lt (Nat.lt_succ_self _)]
    · exact ((gap hg).1 hj).elim
  have matched_value (j : Fin m) (i : Fin n) (he : j.val % (n + 1) = i.val) : t j = z i := by
    rcases pattern j.val j.isLt with ⟨a, hr, hl⟩ | ⟨hr, _⟩
    · have h : a = i := Fin.ext (hr.symm.trans he)
      exact (row (h ▸ hl : Linked (z i) (t j))).1.symm
    · omega
  refine ⟨Nat.dvd_of_mod_eq_zero ?_, matched_value, ?_, ?_⟩
  · rw [← Nat.mod_add_mod, hend, Nat.mod_self]
  · intro j hj
    rcases pattern j.val j.isLt with ⟨i, hr, _⟩ | ⟨_, hg⟩
    · omega
    · exact hg
  · intro hinj
    have hle : n ≤ m := hend ▸ Nat.mod_le m (n + 1)
    by_contra h
    have hne : m ≠ n + 1 := by
      intro he
      rw [he, Nat.mod_self] at hend
      exact NeZero.ne n hend.symm
    let j : Fin m := ⟨n + 1, by omega⟩
    have h0 : t j = z 0 := matched_value j 0 (Nat.mod_self _)
    have hv := congrArg Fin.val (hinj (h0.trans (row start).1))
    change n + 1 = 0 at hv
    omega

end ExpRel
