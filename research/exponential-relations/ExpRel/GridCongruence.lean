import ExpRel.RealGrid

/-! # Congruence for the common rational scale of an all-real orbit -/

namespace ExpRel
namespace RealGrid

variable {n : ℕ} [NeZero n] (G : RealGrid n)

/-- All labels have the same residue. Since they generate the unit ideal,
a common label coefficient can be cancelled even for composite modulus. -/
private theorem cancel_label (x y : ZMod G.g) {i j : Fin n}
    (e : (G.a i : ZMod G.g) * x = (G.a j : ZMod G.g) * y) : x = y := by
  have lab (l : Fin n) : (G.a l : ZMod G.g) = (G.a G.lo : ZMod G.g) := by
    rw [G.lab l, Int.cast_add, Int.cast_mul, Int.cast_natCast, ZMod.natCast_self,
      zero_mul, add_zero]
  rw [lab i, lab j] at e
  have cancel (c : ℤ) (hc : c ∈ Submodule.span ℤ (Set.range G.a)) :
      (c : ZMod G.g) * x = (c : ZMod G.g) * y := by
    induction hc using Submodule.span_induction with
    | mem a ha =>
      obtain ⟨l, rfl⟩ := ha
      rwa [lab l]
    | zero => simp
    | add a b _ _ ha hb => rw [Int.cast_add, add_mul, add_mul, ha, hb]
    | smul r a _ ha => rw [zsmul_eq_mul, Int.cast_id, Int.cast_mul, mul_assoc, ha, mul_assoc]
  simpa only [Int.cast_one, one_mul] using cancel 1 G.prim

/-- The primitive step size divides the sum of the numerator and denominator.
The generators need not include a step of length one. -/
theorem divides : G.g ∣ G.p + G.q := by
  have powers (i : Fin n) : (G.q : ZMod G.g) ^ G.k i = (-(G.p : ZMod G.g)) ^ G.k i := by
    apply G.cancel_label _ _ (i := finRotate n i) (j := finRotate n G.lo)
    simpa only [Int.cast_mul, Int.cast_pow, Int.cast_neg, Int.cast_natCast] using
      congrArg (fun a : ℤ => (a : ZMod G.g)) (G.rule i)
  have hk : G.k G.hi ≠ 0 := by
    intro he
    have h := G.lab G.hi
    rw [he, Nat.cast_zero, mul_zero, add_zero] at h
    exact (ne_of_gt (lt_trans G.neg G.pos)) h
  have hc : IsCoprime ((G.q : ZMod G.g) ^ G.k G.hi) ((-(G.p : ZMod G.g)) ^ G.k G.hi) :=
    (G.cop.symm.cast.neg_right).pow
  have hq : IsUnit (G.q : ZMod G.g) :=
    (isUnit_pow_iff hk).mp (isCoprime_self.mp (by rwa [← powers G.hi] at hc))
  have hp : IsUnit (-(G.p : ZMod G.g)) :=
    (isUnit_pow_iff hk).mp (isCoprime_self.mp (by rwa [powers G.hi] at hc))
  have eq (c : ℤ) (hc : c ∈ Submodule.span ℤ (Set.range (fun i => (G.k i : ℤ)))) :
      hq.unit ^ c = hp.unit ^ c := by
    induction hc using Submodule.span_induction with
    | mem a ha =>
      obtain ⟨i, rfl⟩ := ha
      rw [zpow_natCast, zpow_natCast]
      apply Units.ext
      exact powers i
    | zero => rw [zpow_zero, zpow_zero]
    | add a b _ _ ha hb => rw [zpow_add, zpow_add, ha, hb]
    | smul r a _ ha => rw [zsmul_eq_mul, Int.cast_id, zpow_mul', zpow_mul', ha]
  have h := eq 1 G.steps
  rw [zpow_one, zpow_one] at h
  have e : (G.q : ZMod G.g) = -(G.p : ZMod G.g) := congrArg Units.val h
  rw [← ZMod.natCast_eq_zero_iff, Nat.cast_add, e, add_neg_cancel]

end RealGrid
end ExpRel
