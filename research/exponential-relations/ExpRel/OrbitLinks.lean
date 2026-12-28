import ExpRel.Matching

/-! # Links between cycles and heights

Only the first tuple needs full velocity space. No independence or
non-repetition condition is imposed on the second tuple.
-/

namespace ExpRel
open ExponentMap

variable {K : Base} {κ : Type} [Finite κ] {t : κ → ℂ} {τ : Equiv.Perm κ}

/-- For two permutation blocks, linked coordinates coincide. -/
theorem cycle_link_eq {ι : Type} [Finite ι] {z : ι → ℂ} {σ : Equiv.Perm ι}
    (h : Monomial K z (shift σ)) (g : Monomial K t (shift τ))
    (A : Realization) (hK : Rigid K) (hz : velocities K z = ⊤)
    {i : ι} {j : κ} (hij : Linked (z i) (t j)) : z i = t j := by
  obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl (σ i))
    (active_left t (top_active hz (σ i)))
  have row : D (z (σ i)) / z (σ i) / z i = D (t (τ j)) / t (τ j) / t j :=
    h.row g A hK hij D hd
  have e : D (z (σ i)) / z (σ i) = 1 := hone (.inl _) (.refl _)
  rw [e] at row
  by_cases link : Linked (z (σ i)) (t (τ j))
  · have e' : D (t (τ j)) / t (τ j) = 1 := hone (.inr _) link
    rwa [e', one_div, one_div, inv_inj] at row
  · have e' : D (t (τ j)) / t (τ j) = 0 := hzero (.inr _) link
    rw [e', zero_div] at row
    exact (div_ne_zero one_ne_zero (h.nz i) row).elim

/-- Every height row, including the terminal one, has a negative anchor
term. A link to a cycle would force the next cycle coordinate to be linked
to this anchor, whose own row cannot be a cycle row. -/
theorem height_cycle_unlinked {n : ℕ} [NeZero n] {z : Fin n → ℂ}
    (h : Monomial K z (heightMap n)) (g : Monomial K t (shift τ))
    (A : Realization) (hK : Rigid K) (hz : velocities K z = ⊤) (hn : 2 ≤ n)
    (i : Fin n) (j : κ) : ¬ Linked (z i) (t j) := by
  intro hij
  obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl 0)
    (active_left t (top_active hz 0))
  have e0 : D (z 0) / z 0 = 1 := hone (.inl 0) (.refl _)
  have force (k : Fin n) (l : κ) (link : Linked (z k) (t l)) : Linked (z 0) (t (τ l)) := by
    by_contra hf
    have er : D (t (τ l)) / t (τ l) = 0 := hzero (.inr _) hf
    have el : (if finRotate n k = 0 then 0 else D (z (finRotate n k)) / z (finRotate n k)) = 0 := by
      split
      · rfl
      next hne => exact hzero (.inl _) (fun e => hne (top_unlinked hz h.nz e).symm)
    have row := h.row g A hK link D hd
    change ((if finRotate n k = 0 then 0 else D (z (finRotate n k)) / z (finRotate n k)) -
      D (z 0) / z 0) / z k = D (t (τ l)) / t (τ l) / t l at row
    rw [el, e0, er, zero_div] at row
    exact div_ne_zero (sub_ne_zero.mpr zero_ne_one) (h.nz k) row
  have a := force i j hij
  have b := force 0 (τ j) a
  have hn0 : finRotate n 0 ≠ 0 := by
    rw [finRotate_apply, zero_add]
    apply Fin.ne_of_val_ne
    rw [Fin.val_one', Nat.mod_eq_of_lt (show 1 < n from hn), Fin.val_zero]
    exact one_ne_zero
  -- A simultaneous unit logarithmic velocity cancels the two terms of the
  -- anchor row but leaves the single cycle term unchanged.
  obtain ⟨E, he, hev⟩ := mem_velocities.mp (show z ∈ velocities K z by rw [hz]; trivial)
  have row := h.row g A hK a E he
  rw [heightMap_apply, ite_eq_right hn0] at row
  change (E (z (finRotate n 0)) / z (finRotate n 0) - E (z 0) / z 0) / z 0 =
    E (t (τ (τ j))) / t (τ (τ j)) / t (τ j) at row
  rw [← b E, hev, hev, div_self (h.nz _), div_self (h.nz _), sub_self, zero_div] at row
  exact div_ne_zero one_ne_zero (g.nz _) row.symm

end ExpRel
