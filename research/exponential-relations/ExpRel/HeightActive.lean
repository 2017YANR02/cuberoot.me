import ExpRel.Height
import ExpRel.Mask

/-! # Full velocity space of a height block with an active anchor

After masking the anchor class, transport gives the constant vector −1 on
the active coordinates. A missing row would force its successor to be equal
to the anchor, contradicting the corresponding exponential equation.
-/

namespace ExpRel

variable {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ}

theorem height_anchor_vector (h : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ha : Active (velocities K t) 0) (hne : ∀ i, Complex.exp (t i) ≠ 1)
    (he : ∀ i, finRotate m i ≠ 0 → t 0 * Complex.exp (t i) = t (finRotate m i)) :
    (fun _ : Fin m => (-1 : ℂ)) ∈ velocities K t := by
  obtain ⟨w, hw, hin, hout⟩ := h.mask A hK 0 ha
  have h0 := hin 0 (Linked.refl _)
  let r := (heightMap m).B (fun j => w j / t j)
  have hr : r ∈ velocities K t := h.forward A hK w hw
  have hrow (i : Fin m) : r i = -1 ∨
      (finRotate m i ≠ 0 ∧ Linked (t 0) (t (finRotate m i)) ∧ ¬ Active (velocities K t) i) := by
    dsimp only [r]
    rw [heightMap_apply, h0, div_self (h.nz 0)]
    by_cases hn : finRotate m i = 0
    · exact .inl (by rw [ite_eq_left hn, zero_sub])
    by_cases hl : Linked (t 0) (t (finRotate m i))
    · refine .inr ⟨hn, hl, ?_⟩
      rintro ⟨v, hv, hvne⟩
      obtain ⟨u, hu, rfl⟩ := h.backward A hK v hv
      obtain ⟨D, _, hD⟩ := mem_velocities.mp hu
      have eq := hl D
      rw [hD, hD] at eq
      exact hvne (by rw [heightMap_apply, ite_eq_right hn, eq, sub_self])
    · exact .inl (by rw [ite_eq_right hn, hout _ hl, zero_div, zero_sub])
  have hactive (i : Fin m) (hi : Active (velocities K t) i) : r i = -1 :=
    (hrow i).resolve_right fun hbad => hbad.2.2 hi
  suffices e : r = fun _ => -1 by exact e ▸ hr
  funext i
  rcases hrow i with hi | ⟨hn, hl, _⟩
  · exact hi
  have hs : Active (velocities K t) (finRotate m i) :=
    ⟨w, hw, (hin _ hl).symm ▸ h.nz _⟩
  obtain ⟨D, _, hD⟩ := mem_velocities.mp hr
  have eq := (div_eq_div_iff (h.nz 0) (h.nz _)).mp (hl D)
  rw [hD, hD, hactive _ ha, hactive _ hs, neg_one_mul, neg_one_mul, neg_inj] at eq
  exfalso
  apply hne i
  apply mul_left_cancel₀ (h.nz 0)
  rw [he i hn, eq, mul_one]

theorem height_active (h : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ha : Active (velocities K t) 0) (hne : ∀ i, Complex.exp (t i) ≠ 1)
    (he : ∀ i, finRotate m i ≠ 0 → t 0 * Complex.exp (t i) = t (finRotate m i)) :
    ∀ i, Active (velocities K t) i :=
  fun _ => ⟨_, height_anchor_vector h A hK ha hne he, neg_ne_zero.mpr one_ne_zero⟩

theorem height_full (h : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ha : Active (velocities K t) 0) (hne : ∀ i, Complex.exp (t i) ≠ 1)
    (he : ∀ i, finRotate m i ≠ 0 → t 0 * Complex.exp (t i) = t (finRotate m i))
    (hi : Function.Injective t) : velocities K t = ⊤ := by
  apply top_of_separates _ (height_active h A hK ha hne he)
  obtain ⟨D, _, hD⟩ := mem_velocities.mp (height_anchor_vector h A hK ha hne he)
  intro i j hij
  refine ⟨_, ?_, h.diagonal A hK D⟩
  intro e
  have eq := (div_eq_div_iff (h.nz i) (h.nz j)).mp e
  rw [hD, hD, neg_one_mul, neg_one_mul, neg_inj] at eq
  exact hij (hi eq.symm)

end ExpRel
