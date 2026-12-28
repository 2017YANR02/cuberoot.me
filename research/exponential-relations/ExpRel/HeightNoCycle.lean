import ExpRel.Matching

/-! # A cycle cannot supply a height block

The first height row sees two distinct logarithmic coordinates. A cycle
row sees only one, even when its argument tuple has repetitions.
-/

namespace ExpRel
open ExponentMap

/-- A target of height at least two cannot first lose independence in a
cycle step, regardless of the length of the supplying cycle. -/
theorem exclude_cycle {n m : ℕ} [NeZero n] {K L : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}
    (h : Monomial K z (heightMap n)) (g : Monomial K t (shift (finRotate m)))
    (A : Realization) (hK : Rigid K) (hs : Step K L t)
    (ht : velocities K z = ⊤) (hb : velocities L z = ⊥) (hn : 2 ≤ n) : False := by
  obtain ⟨j, hj⟩ := h.matching g A hK hs ht hb 0
  let a := finRotate n 0
  let b := finRotate m j
  have ha : a ≠ 0 := by
    dsimp only [a]
    rw [finRotate_apply, zero_add]
    apply Fin.ne_of_val_ne
    rw [Fin.val_one', Nat.mod_eq_of_lt (show 1 < n from hn), Fin.val_zero]
    exact one_ne_zero
  have forced (i : Fin n) (hi : i = 0 ∨ i = a) : Linked (z i) (t b) := by
    obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl i)
      (active_left t (top_active ht i))
    have e : ((if a = 0 then 0 else D (z a) / z a) - D (z 0) / z 0) / z 0 =
        D (t b) / t b / t j := h.row g A hK hj D hd
    by_contra hfail
    have ez : D (t b) / t b = 0 := hzero (.inr b) hfail
    rw [ite_eq_right ha, ez, zero_div] at e
    have eq := sub_eq_zero.mp ((div_eq_zero_iff.mp e).resolve_right (h.nz 0))
    have ei : D (z i) / z i = 1 := hone (.inl i) (.refl _)
    have off (k : Fin n) (hk : i ≠ k) : D (z k) / z k = 0 :=
      hzero (.inl k) (fun he => hk (top_unlinked ht h.nz he))
    rcases hi with rfl | rfl
    · exact zero_ne_one ((off a ha.symm).symm.trans (eq.trans ei))
    · exact one_ne_zero (ei.symm.trans (eq.trans (off 0 ha)))
  exact ha (top_unlinked ht h.nz ((forced a (.inr rfl)).trans (forced 0 (.inl rfl)).symm))

end ExpRel
