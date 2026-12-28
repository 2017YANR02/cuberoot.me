import ExpRel.RealGrid

/-! # The three-step integer grid

The two endpoint images have magnitudes one and eight. The span of nine,
mixed signs and congruence modulo three force both images to be endpoints.
This already contradicts transitivity, without prescribing the signs of the images.
-/

namespace ExpRel

theorem RealGrid.no_three {n : ℕ} [NeZero n] (G : RealGrid n) (hn : 3 ≤ n)
    (mag : ∀ i, (G.a (finRotate n i)).natAbs = G.p ^ G.k i * G.q ^ (G.N - G.k i))
    (hN : G.N = 3) (hg : G.g = 3)
    (hpq : (G.p = 1 ∧ G.q = 2) ∨ (G.p = 2 ∧ G.q = 1)) : False := by
  have grid (i : Fin n) : G.a i = G.a G.lo + 3 * (G.k i : ℤ) ∧ G.k i ≤ 3 := by
    exact ⟨by simpa only [hg, Nat.cast_ofNat] using G.lab i, hN ▸ G.leN i⟩
  have span : G.a G.hi = G.a G.lo + 9 := by
    have h := (grid G.hi).1
    norm_num [G.stop, hN] at h
    exact h
  have images :
      ((G.a (finRotate n G.lo)).natAbs = 8 ∧ (G.a (finRotate n G.hi)).natAbs = 1) ∨
      ((G.a (finRotate n G.lo)).natAbs = 1 ∧ (G.a (finRotate n G.hi)).natAbs = 8) := by
    rw [mag, mag, G.start, G.stop, hN]
    rcases hpq with ⟨hp, hq⟩ | ⟨hp, hq⟩ <;> norm_num [hp, hq]
  have extrema : (G.a G.lo = -8 ∧ G.a G.hi = 1) ∨
      (G.a G.lo = -1 ∧ G.a G.hi = 8) := by
    have h₁ := grid (finRotate n G.lo)
    have h₂ := grid (finRotate n G.hi)
    have hl := G.neg
    have hh := G.pos
    omega
  have endpoints (i : Fin n) (hi : (G.a i).natAbs = 1 ∨ (G.a i).natAbs = 8) :
      i = G.lo ∨ i = G.hi := by
    have h := grid i
    have he : G.a i = G.a G.lo ∨ G.a i = G.a G.hi := by omega
    exact he.imp (fun e => G.inj e) (fun e => G.inj e)
  have two (i : Fin n) : finRotate n (finRotate n i) ≠ i := by
    intro he
    rw [finRotate_apply, finRotate_apply, add_assoc] at he
    have h := congrArg Fin.val (add_left_cancel (he.trans (add_zero i).symm))
    rw [Fin.val_add, Fin.val_one', Nat.mod_eq_of_lt (show 1 < n by omega),
      Nat.mod_eq_of_lt (show 1 + 1 < n by omega), Fin.val_zero] at h
    contradiction
  rcases endpoints (finRotate n G.lo) (by tauto) with h | h
  · exact two G.lo (by rw [h, h])
  rcases endpoints (finRotate n G.hi) (by tauto) with e | e
  · exact two G.lo (by rw [h, e])
  · exact two G.hi (by rw [e, e])

end ExpRel
