import ExpRel.Matching

/-! # Uniqueness of a supplying height block with unit coefficients

The matching pattern could in principle repeat after one extra row. For
unit coefficients that row would force the endpoint to exponentiate to one.
-/

namespace ExpRel

private theorem rotate_wrap {d : ℕ} [NeZero d] {i : Fin d} (h : i.val + 1 = d) :
    finRotate d i = 0 := by
  obtain ⟨k, rfl⟩ := Nat.exists_eq_succ_of_ne_zero (NeZero.ne d)
  have hlast : i = Fin.last k := Fin.ext (Nat.succ.inj h)
  rw [hlast, finRotate_last]

private theorem rotate_next {d : ℕ} [NeZero d] {i : Fin d} (h : i.val + 1 < d) :
    finRotate d i ≠ 0 ∧ (finRotate d i).val = i.val + 1 := by
  have e : (finRotate d i).val = i.val + 1 := by
    rw [finRotate_apply]
    exact Fin.val_add_one_of_lt' h
  exact ⟨Fin.ne_of_val_ne (by rw [e, Fin.val_zero]; omega), e⟩

/-- A matching unweighted block has the same length, endpoint and ordered
arguments as the target. Non-torsion of the endpoint exponential is stronger
than needed here. It suffices to exclude one. -/
theorem unweighted_unique {n m : ℕ} [NeZero n] [NeZero m]
    {z : Fin n → ℂ} {t : Fin m → ℂ} {Y W : ℂ}
    (h0 : z 0 ≠ 0) (hy : Complex.exp Y ≠ 1)
    (ez : ∀ i, z 0 * Complex.exp (z i) = if finRotate n i = 0 then Y else z (finRotate n i))
    (et : ∀ j, t 0 * Complex.exp (t j) = if finRotate m j = 0 then W else t (finRotate m j))
    (hd : n + 1 ∣ m + 1)
    (hp : ∀ j : Fin m, ∀ i : Fin n, j.val % (n+1) = i.val → t j = z i) :
    n = m ∧ Y = W ∧ ∀ j : Fin m, ∀ i : Fin n, j.val = i.val → t j = z i := by
  have hn := NeZero.pos n
  have hle := Nat.le_of_dvd (Nat.succ_pos m) hd
  have agree (j : Fin m) (i : Fin n) (h : j.val = i.val) : t j = z i :=
    hp j i (by rw [h, Nat.mod_eq_of_lt (Nat.lt_succ_of_lt i.isLt)])
  have anchor : t 0 = z 0 := agree 0 0 rfl
  let i : Fin n := ⟨n - 1, by omega⟩
  let j : Fin m := ⟨n - 1, by omega⟩
  have hi : i.val + 1 = n := by dsimp [i]; omega
  have hj : j.val + 1 = n := hi
  have last := et j
  rw [anchor, agree j i rfl, ez i, ite_eq_left (rotate_wrap hi)] at last
  have same : n = m := by
    by_contra hne
    -- A second copy has room for the endpoint and the next anchor.
    have hd' : n + 1 ∣ m + 1 - (n + 1) := Nat.dvd_sub hd (dvd_refl _)
    have bound := Nat.le_of_dvd (by omega : 0 < m + 1 - (n + 1)) hd'
    obtain ⟨hne₁, h₁⟩ := rotate_next (i := j) (by omega)
    rw [ite_eq_right hne₁] at last
    obtain ⟨hne₂, h₂⟩ := rotate_next (i := finRotate m j) (by omega)
    have reset := et (finRotate m j)
    rw [anchor, ← last, ite_eq_right hne₂, hp _ 0 (by rw [h₂, h₁, hj, Nat.mod_self]; rfl)]
      at reset
    exact hy (mul_left_cancel₀ h0 (reset.trans (mul_one _).symm))
  rw [ite_eq_left (rotate_wrap (hj.trans same))] at last
  exact ⟨same, last, agree⟩

end ExpRel
