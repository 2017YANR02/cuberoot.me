import ExpRel.LinearCycles
import ExpRel.Slope

/-! # Mixed algebraic correspondences on cycles

Each edge may use a different curve and a different branch. A logarithmic
slope records one edge; the argument below uses no choice of elimination
polynomial, degree, or parametrization.
-/

noncomputable section
namespace ExpRel
open OAI.NumberTheory.Transcendence.FieldDerivation

/-- The one-variable consequence of the residue theorem used in this file. -/
def ResidueTest : Prop := ∀ {x y c : ℂ}, Transcendental ℚ y →
  (∀ D : Der, D y / y = c * D x) → Transcendental ℚ c

variable {ι : Type} [Finite ι] {z : ι → ℂ} {σ : Equiv.Perm ι}

/-- Independent additive directions give independent differential directions. -/
private theorem move_one (A : Realization) (hc : Controlled ⊥ z)
    (i j : ι) (hne : z i ∉ Submodule.span ℚ ({z j} : Set ℂ)) :
    ∃ D : Der, D (z i) ≠ 0 ∧ D (z j) = 0 := by
  rw [← Subspace.forall_mem_dualAnnihilator_apply_eq_zero_iff] at hne
  push Not at hne
  obtain ⟨φ, hφ, hni⟩ := hne
  have hj := (Submodule.mem_dualAnnihilator _).mp hφ _
    (Submodule.mem_span_singleton_self (z j))
  let f := (algebraMap ℚ ℂ).toAddMonoidHom.comp φ.toAddMonoidHom
  obtain ⟨E, he⟩ := A f
  have hE : Kills E ⊥ := by
    intro x hx
    obtain ⟨q, rfl⟩ := IntermediateField.mem_bot.mp hx
    exact E.map_algebraMap q
  have hr : (fun i => f (z i)) ∈ (defects ⊥ z).range := ⟨⟨E, hE⟩, funext fun i => he (z i)⟩
  rw [← (transfer A bot_rigid hc).1] at hr
  obtain ⟨D, hd⟩ := hr
  refine ⟨D.val, ?_, ?_⟩
  · exact fun h => hni (by
      apply (algebraMap ℚ ℂ).injective
      rw [map_zero]
      exact (congrFun hd i).symm.trans h)
  · exact (congrFun hd j).trans (by
      change algebraMap ℚ ℂ (φ (z j)) = 0
      rw [hj, map_zero])

private theorem moves_slope {x c : ℂ} (hc : Transcendental ℚ c)
    (h : ∀ D : Der, D x = 0 → D c = 0) (D : Der) (hd : D x ≠ 0) : D c ≠ 0 := by
  intro he
  apply hc
  refine isAlgebraic_iff_deriv_zero.mpr fun E => ?_
  have hz := h (E - (E x / D x) • D) (by
    rw [Derivation.sub_apply, Derivation.smul_apply, smul_eq_mul, div_mul_cancel₀ _ hd, sub_self])
  simpa only [Derivation.sub_apply, Derivation.smul_apply, he, smul_zero, sub_zero] using hz

/-- No pair can be on the same rational line. This condition is necessary for
algebraic independence and sufficient for the entire family here. -/
theorem mixed_curves (A : Realization) (R : ResidueTest) {n : ℕ}
    (hn : ∀ i, z i ≠ 0)
    (hp : ∀ i j, i ≠ j → z i ∉ Submodule.span ℚ ({z j} : Set ℂ))
    (hy : ∀ i, Transcendental ℚ (Complex.exp (z i)))
    (hc : ∀ i, IsAlgebraic (IntermediateField.adjoin ℚ ({z (σ i)} : Set ℂ))
      (Complex.exp (z i))) (ho : LongOrbits σ n) :
    AlgebraicIndependent (tower n) z := by
  have ctrl : Controlled ⊥ z := fun D _ h i =>
    deriv_zero_of_isAlgebraic_adjoin (hc i) (by simp [h])
  have eu := euler_velocity A ctrl
  have hx (i) : Transcendental ℚ (z i) := by
    obtain ⟨D, _, hD⟩ := mem_velocities.mp eu
    exact fun h => hn i ((hD i).symm.trans (deriv_zero_of_isAlgebraic D h))
  choose c cn cz ck using fun i => slope_exists (hx (σ i)) (hy i) (hc i)
  have rot : Rotation ⊥ z σ c := ⟨cn, fun D _ i => cz i D⟩
  have sep : Separated c := by
    intro i j hij
    obtain ⟨D, di, dj⟩ := move_one A ctrl _ _ (hp _ _ (σ.injective.ne hij))
    refine ⟨D, ?_⟩
    rw [ck j D dj, zero_div]
    exact div_ne_zero (moves_slope (R (hy i) (cz i)) (ck i) D di) (cn i)
  exact rot.over_tower A .base sep ho (rot.full A bot_rigid sep fun i => ⟨z, eu, hn i⟩)

end ExpRel
