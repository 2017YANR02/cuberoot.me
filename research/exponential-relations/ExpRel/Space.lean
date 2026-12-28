import ExpRel.Basic

/-! # Tangent spaces attached to tuples over a field of constants -/

noncomputable section
namespace ExpRel
variable {ι : Type}

/-- The complex subspace of velocities obtainable while holding the base fixed. -/
def velocities (K : Base) (z : ι → ℂ) : Submodule ℂ (ι → ℂ) where
  carrier := {v | ∃ D : Der, Kills D K ∧ ∀ i, D (z i) = v i}
  zero_mem' := ⟨0, fun _ _ => rfl, fun _ => rfl⟩
  add_mem' := by
    rintro v w ⟨D, hd, h⟩ ⟨E, he, g⟩
    exact ⟨D + E, fun x hx => by rw [Derivation.add_apply, hd x hx, he x hx, zero_add],
      fun i => by rw [Derivation.add_apply, h, g, Pi.add_apply]⟩
  smul_mem' := by
    rintro c v ⟨D, hd, h⟩
    exact ⟨c • D, fun x hx => by rw [Derivation.smul_apply, hd x hx, smul_zero],
      fun i => by rw [Derivation.smul_apply, h, Pi.smul_apply]⟩

theorem mem_velocities {K : Base} {z : ι → ℂ} {v : ι → ℂ} :
    v ∈ velocities K z ↔ ∃ D : Der, Kills D K ∧ ∀ i, D (z i) = v i := Iff.rfl

end ExpRel
