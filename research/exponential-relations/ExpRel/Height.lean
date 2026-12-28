import ExpRel.Monomial

/-! # The common factor in a finite tower of exponentials

The last equation has a constant right hand side. Its logarithmic differential
recovers the anchor coordinate, after which the other rows recover every
remaining coordinate. In a rigid base, activity propagates back to the anchor.
-/

noncomputable section
namespace ExpRel

private def heightLinear (m : ℕ) [NeZero m] : (Fin m → ℂ) →ₗ[ℂ] (Fin m → ℂ) where
  toFun v i := (if finRotate m i = 0 then 0 else v (finRotate m i)) - v 0
  map_add' v w := by
    funext i
    simp only [Pi.add_apply]
    split <;> ring
  map_smul' a v := by
    funext i
    simp only [Pi.smul_apply, RingHom.id_apply, smul_eq_mul]
    split <;> ring

/-- The exponent map with a common denominator and a constant final numerator. -/
def heightMap (m : ℕ) [NeZero m] : ExponentMap (Fin m) where
  B := heightLinear m
  inj := by
    intro v w h
    have e (i : Fin m) :
        (if finRotate m i = 0 then 0 else v (finRotate m i)) - v 0 =
        (if finRotate m i = 0 then 0 else w (finRotate m i)) - w 0 := congrFun h i
    obtain ⟨k, hk⟩ := (finRotate m).surjective 0
    have h0 : v 0 = w 0 := by simpa only [ite_eq_left hk, zero_sub, neg_inj] using e k
    funext j
    obtain ⟨i, rfl⟩ := (finRotate m).surjective j
    by_cases hi : finRotate m i = 0
    · rw [hi, h0]
    · simpa only [ite_eq_right hi, h0, sub_left_inj] using e i
  commute D v := by
    funext i
    change D ((if finRotate m i = 0 then 0 else v (finRotate m i)) - v 0) =
      (if finRotate m i = 0 then 0 else D (v (finRotate m i))) - D (v 0)
    split <;> simp

variable {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ}

theorem heightMap_apply (v : Fin m → ℂ) (i : Fin m) :
    (heightMap m).B v i = (if finRotate m i = 0 then 0 else v (finRotate m i)) - v 0 :=
  rfl

theorem height_law {b : ℂ} (hb : b ∈ K) (ht : ∀ i, t i ≠ 0)
    (he : ∀ i, t 0 * Complex.exp (t i) = if finRotate m i = 0 then b else t (finRotate m i)) :
    Monomial K t (heightMap m) where
  nz := ht
  law D hd := by
    funext i
    have h : D (Complex.exp (t i)) / Complex.exp (t i) =
        D (t 0 * Complex.exp (t i)) / (t 0 * Complex.exp (t i)) - D (t 0) / t 0 := by
      rw [D.leibniz, smul_eq_mul, smul_eq_mul]
      field_simp [ht 0, Complex.exp_ne_zero]
      ring
    rw [heightMap_apply, h, he i]
    split
    · rw [hd b hb, zero_div]
    · rfl

/-- Nonzero motion at any coordinate entails nonzero motion at the anchor. -/
theorem height_anchor (h : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (i : Fin m) (ha : Active (velocities K t) i) : Active (velocities K t) 0 := by
  by_contra h0
  apply h0
  refine cycle_propagate ?_ i ha 0
  intro j hj
  have hne : finRotate m j ≠ 0 := fun e => h0 (e ▸ hj)
  obtain ⟨v, hv, hn⟩ := hj
  obtain ⟨D, hd, e⟩ := mem_velocities.mp hv
  have hzero : v 0 = 0 := by
    by_contra hn0
    exact h0 ⟨v, hv, hn0⟩
  have hlog := log_velocity A hK h.controlled D hd
  rw [h.law D hd] at hlog
  refine ⟨_, hlog, ?_⟩
  rw [heightMap_apply, ite_eq_right hne, e, e, hzero, zero_div, sub_zero]
  exact div_ne_zero hn (h.nz _)

end ExpRel
