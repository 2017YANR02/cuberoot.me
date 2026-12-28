import ExpRel.RealGrid

/-! # Exact magnitudes of primitive cycle labels

The last row fixes the denominator of the first successor. All successor
magnitudes then have a common integer factor, which primitivity removes.
-/

namespace ExpRel

/-- There is no additional common scale in the successor magnitudes. -/
theorem RealGrid.magnitude {n : ℕ} [NeZero n] (G : RealGrid n) (i : Fin n) :
    (G.a (finRotate n i)).natAbs = G.p ^ G.k i * G.q ^ (G.N - G.k i) := by
  let b := fun j => (G.a (finRotate n j)).natAbs
  have rule (j) : b j * G.q ^ G.k j = b G.lo * G.p ^ G.k j := by
    simpa only [b, Int.natAbs_mul, Int.natAbs_pow, Int.natAbs_neg,
      Int.natAbs_natCast] using congrArg Int.natAbs (G.rule j)
  have hdiv : G.q ^ G.N ∣ b G.lo := by
    apply (G.cop.symm.pow G.N G.N).dvd_of_dvd_mul_right
    have h := rule G.hi
    rw [G.stop] at h
    rw [← h]
    exact dvd_mul_left _ _
  obtain ⟨c, hc⟩ := hdiv
  have hscale (j) : b j = c * (G.p ^ G.k j * G.q ^ (G.N - G.k j)) := by
    apply Nat.eq_of_mul_eq_mul_right (pow_pos G.hq (G.k j))
    rw [rule j, hc, mul_assoc c, mul_assoc (G.p ^ G.k j), ← pow_add,
      Nat.sub_add_cancel (G.leN j)]
    ac_rfl
  have hall : ∀ a ∈ Submodule.span ℤ (Set.range G.a), (c : ℤ) ∣ a := by
    intro a ha
    induction ha using Submodule.span_induction with
    | mem y hy =>
      obtain ⟨j, rfl⟩ := hy
      obtain ⟨k, rfl⟩ := (finRotate n).surjective j
      exact Int.natCast_dvd.mpr ⟨_, hscale k⟩
    | zero => exact dvd_zero _
    | add y z _ _ h₁ h₂ => exact dvd_add h₁ h₂
    | smul a y _ h =>
      rw [zsmul_eq_mul]
      exact dvd_mul_of_dvd_right h a
  have hone : c = 1 := Nat.dvd_one.mp (Int.natCast_dvd.mp (hall 1 G.prim))
  exact (hscale i).trans (by rw [hone, one_mul])

end ExpRel
