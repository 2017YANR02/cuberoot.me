import ExpRel.Transfer

/-! # Separation of logarithmic derivatives along a finite map -/

namespace ExpRel

/-- Even when the map has collisions, the pullback of logarithmic velocities
precludes a constant ratio between distinct coordinates of the tuple. -/
theorem log_separation {ι : Type} [Finite ι] {K : Base} {z : ι → ℂ}
    (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (hn : ∀ i, z i ≠ 0) (hi : Function.Injective z) (f : ι → ι)
    (ha : ∀ i, ∃ v ∈ velocities K z, v i ≠ 0)
    (hr : ∀ v ∈ velocities K z, (fun i => v (f i) / z (f i)) ∈ velocities K z)
    (i j : ι) (hij : i ≠ j) : ∃ D : Der, D (z i) / z i ≠ D (z j) / z j := by
  by_contra! h
  let c := z i / z j
  have hc : c * z j = z i := div_mul_cancel₀ _ (hn j)
  have hscale (D : Der) : D (z i) = c * D (z j) := by
    have e := (div_eq_div_iff (hn i) (hn j)).mp (h D)
    exact ((eq_div_iff (hn j)).mpr e).trans (by unfold c; ring)
  have hcD (D : Der) : D c = 0 := by
    have e := congrArg D hc
    rw [D.leibniz, smul_eq_mul, smul_eq_mul, hscale D] at e
    exact (mul_eq_zero.mp (add_eq_left.mp e)).resolve_left (hn j)
  -- Applying the pullback to a velocity transports the proportionality.
  let r := c * z (f i) / z (f j)
  have hrz : r * z (f j) = c * z (f i) := div_mul_cancel₀ _ (hn (f j))
  have hrv (v : ι → ℂ) (hv : v ∈ velocities K z) : v (f i) = r * v (f j) := by
    obtain ⟨D, _, hD⟩ := mem_velocities.mp (hr v hv)
    have e := hscale D
    rw [hD i, hD j] at e
    exact ((div_eq_iff (hn (f i))).mp e).trans (by unfold r; ring)
  obtain ⟨v, hv, hvj⟩ := ha (f j)
  -- Differentiating the transported relation shows that r is constant too.
  have hrD (D : Der) : D r = 0 := by
    have e := congrArg D (hrv v hv)
    rw [D.leibniz, smul_eq_mul, smul_eq_mul, hrv _ (derivative_velocity A hK hz D hv)] at e
    exact (mul_eq_zero.mp (add_eq_left.mp e.symm)).resolve_left hvj
  obtain ⟨D, _, hD⟩ := mem_velocities.mp hv
  have e := congrArg D hrz
  simp only [Derivation.leibniz, hrD, hcD, mul_zero, add_zero, smul_eq_mul, hD,
    ← hrv v hv] at e
  have hvi : v (f i) ≠ 0 := by
    rw [hrv v hv]
    exact mul_ne_zero (div_ne_zero (mul_ne_zero (div_ne_zero (hn i) (hn j))
      (hn (f i))) (hn (f j))) hvj
  have hone : c = 1 := (mul_left_eq_self₀.mp e.symm).resolve_right hvi
  exact hij (hi (by rw [← hc, hone, one_mul]))

end ExpRel
