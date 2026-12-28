import ExpRel.HeightSeeds
import ExpRel.HeightActive

/-! # The endpoint obstruction for a height block

If the anchor moves, an inactive row must reset the argument to the
anchor. The recurrence then repeats up to the endpoint, forcing an
earlier occurrence of the endpoint and an endpoint exponential of one.
-/

namespace ExpRel

variable {n : ℕ} [NeZero n] {K : Base} {z : Fin n → ℂ} {Y : ℂ}

/-- Mask the anchor class. Its transform is minus one on active rows.
On an inactive row the successor must be in the anchor class, so the
same transform proves equality of the successor and the anchor. -/
private theorem inactive_reset (h : Monomial K z (heightMap n)) (A : Realization) (hK : Rigid K)
    (ha : Active (velocities K z) 0) (i : Fin n) (hi : ¬ Active (velocities K z) i) :
    finRotate n i ≠ 0 ∧ z (finRotate n i) = z 0 := by
  obtain ⟨w, hw, hin, hout⟩ := h.mask A hK 0 ha
  let r := (heightMap n).B (fun j => w j / z j)
  have hr : r ∈ velocities K z := h.forward A hK w hw
  have row (j : Fin n) : r j = -1 ∨
      (finRotate n j ≠ 0 ∧ Linked (z 0) (z (finRotate n j)) ∧ ¬ Active (velocities K z) j) := by
    dsimp only [r]
    rw [heightMap_apply, hin 0 (Linked.refl _), div_self (h.nz 0)]
    by_cases hn : finRotate n j = 0
    · exact .inl (by rw [ite_eq_left hn, zero_sub])
    by_cases hl : Linked (z 0) (z (finRotate n j))
    · refine .inr ⟨hn, hl, ?_⟩
      rintro ⟨v, hv, hvne⟩
      obtain ⟨u, hu, rfl⟩ := h.backward A hK v hv
      obtain ⟨D, _, hD⟩ := mem_velocities.mp hu
      have eq := hl D
      rw [hD, hD] at eq
      exact hvne (by rw [heightMap_apply, ite_eq_right hn, eq, sub_self])
    · exact .inl (by rw [ite_eq_right hn, hout _ hl, zero_div, zero_sub])
  have active (j) (hj : Active (velocities K z) j) : r j = -1 :=
    (row j).resolve_right fun hbad => hbad.2.2 hj
  obtain ⟨hn, hl, _⟩ := (row i).resolve_left fun e =>
    hi ⟨r, hr, e.trans_ne (neg_ne_zero.mpr one_ne_zero)⟩
  have hs : Active (velocities K z) (finRotate n i) :=
    ⟨w, hw, (hin _ hl).trans_ne (h.nz _)⟩
  obtain ⟨D, _, hD⟩ := mem_velocities.mp hr
  have eq := (div_eq_div_iff (h.nz 0) (h.nz _)).mp (hl D)
  rw [hD, hD, active _ ha, active _ hs, neg_one_mul, neg_one_mul, neg_inj] at eq
  exact ⟨hn, eq⟩

/-- A deterministic height chain with a new endpoint has distinct arguments. -/
private theorem distinct_before_endpoint (hne : ∀ i, z i ≠ Y)
    (e : ∀ i, z 0 * Complex.exp (z i) = if finRotate n i = 0 then Y else z (finRotate n i)) :
    Function.Injective z := by
  have next (i j : Fin n) (hij : z i = z j) :
      z (finRotate n i) = z (finRotate n j) ∧ (finRotate n i = 0 ↔ finRotate n j = 0) := by
    have h := (e i).symm.trans ((congrArg (fun x => z 0 * Complex.exp x) hij).trans (e j))
    split_ifs at h with hi hj hj
    · simp only [hi, hj, iff_self, and_self]
    · exact (hne _ h.symm).elim
    · exact (hne _ h).elim
    · exact ⟨h, iff_of_false hi hj⟩
  let p := fun i => ∀ j, z i = z j → i = j
  obtain ⟨k, hk⟩ := (finRotate n).surjective 0
  have last : p k := fun j hj =>
    (finRotate n).injective (hk.trans ((next k j hj).2.mp hk).symm)
  have back (i) (hi : p (finRotate n i)) : p i :=
    fun j h => (finRotate n).injective (hi _ (next i j h).1)
  exact fun i j h => cycle_propagate back k last i j h

/-- A nonunit endpoint exponential suffices, including nontrivial roots
of unity. For a unit endpoint exponential it suffices to be the first hit. -/
theorem nonunit_no_return (h : Monomial K z (heightMap n)) (A : Realization) (hK : Rigid K)
    (ha : Active (velocities K z) 0) (hY : Y ∈ K)
    (hy : Complex.exp Y ≠ 1 ∨ ∀ i, z i ≠ Y)
    (e : ∀ i, z 0 * Complex.exp (z i) = if finRotate n i = 0 then Y else z (finRotate n i)) :
    ∀ i, Complex.exp (z i) ≠ 1 := by
  have fresh : ∀ i, z i ≠ Y := by
    rcases hy with hy | hf
    · intro i hi
      have inactive : ¬ Active (velocities K z) i := by
        rintro ⟨v, hv, hvne⟩
        obtain ⟨D, hD, hd⟩ := mem_velocities.mp hv
        exact hvne (by rw [← hd, hi, hD _ hY])
      obtain ⟨hn, hz⟩ := inactive_reset h A hK ha i inactive
      apply hy
      apply mul_left_cancel₀ (h.nz 0)
      rw [← hi, e, ite_eq_right hn, hz, mul_one]
    · exact hf
  have inj := distinct_before_endpoint fresh e
  intro i hi
  have eq := e i
  rw [hi, mul_one] at eq
  split at eq
  · exact fresh 0 eq
  · rename_i hn
    exact hn (inj eq.symm)

theorem nonunit_active (h : Monomial K z (heightMap n)) (A : Realization) (hK : Rigid K)
    (ha : Active (velocities K z) 0) (hY : Y ∈ K)
    (hy : Complex.exp Y ≠ 1 ∨ ∀ i, z i ≠ Y)
    (e : ∀ i, z 0 * Complex.exp (z i) = if finRotate n i = 0 then Y else z (finRotate n i)) :
    ∀ i, Active (velocities K z) i :=
  height_active h A hK ha (nonunit_no_return h A hK ha hY hy e)
    (fun i hn => (e i).trans (ite_eq_right hn))

end ExpRel
