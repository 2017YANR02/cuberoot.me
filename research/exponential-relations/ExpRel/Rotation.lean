import ExpRel.Transfer
import ExpRel.Diagonal
import ExpRel.Rank
import ExpRel.Tower

/-! # Cyclic transport of velocities

The transfer theorem closes the velocity space under a weighted permutation
and under differentiation by *every* field derivation. Commuting these two
operations produces diagonal operators. This is the source of rigidity.
-/

noncomputable section
namespace ExpRel

variable {ι : Type} {K : Base} {z c : ι → ℂ} {σ : Equiv.Perm ι}

/-- A weighted permutation law for logarithmic velocities. -/
structure Rotation (K : Base) (z : ι → ℂ) (σ : Equiv.Perm ι) (c : ι → ℂ) : Prop where
  nz : ∀ i, c i ≠ 0
  law : ∀ D : Der, Kills D K → ∀ i,
    D (Complex.exp (z i)) / Complex.exp (z i) = c i * D (z (σ i))

/-- The ratios of distinct weights have some nonzero differential. -/
def Separated (c : ι → ℂ) : Prop :=
  ∀ i j, i ≠ j → ∃ D : Der, D (c i) / c i ≠ D (c j) / c j

def Active (U : Submodule ℂ (ι → ℂ)) (i : ι) : Prop := ∃ v ∈ U, v i ≠ 0

theorem Rotation.mono {L : Base} (h : Rotation K z σ c) (e : K ≤ L) :
    Rotation L z σ c :=
  ⟨h.nz, fun D hD => h.law D (fun x hx => hD x (e hx))⟩

theorem Rotation.controlled (h : Rotation K z σ c) : Controlled K z := by
  intro D hD hv i
  have e := (div_eq_iff (Complex.exp_ne_zero _)).mp (h.law D hD i)
  rw [hv, mul_zero, zero_mul] at e
  exact e

def transport (σ : Equiv.Perm ι) (c : ι → ℂ) : (ι → ℂ) →ₗ[ℂ] (ι → ℂ) where
  toFun v i := c i * v (σ i)
  map_add' _ _ := funext fun _ => mul_add _ _ _
  map_smul' _ _ := funext fun _ => mul_left_comm _ _ _

variable [Finite ι]

theorem Rotation.forward (h : Rotation K z σ c) (A : Realization) (hK : Rigid K)
    (v) (hv : v ∈ velocities K z) : transport σ c v ∈ velocities K z := by
  obtain ⟨D, hd, e⟩ := mem_velocities.mp hv
  have hh := log_velocity A hK h.controlled D hd
  simp_rw [h.law D hd, e] at hh
  exact hh

theorem Rotation.backward (h : Rotation K z σ c) (A : Realization) (hK : Rigid K)
    (v) (hv : v ∈ velocities K z) :
    ∃ w ∈ velocities K z, transport σ c w = v := by
  let T : Module.End ℂ (velocities K z) := (transport σ c).restrict (h.forward A hK)
  have hi : Function.Injective T := by
    intro u w he
    apply Subtype.ext
    funext i
    obtain ⟨j, rfl⟩ := σ.surjective i
    exact mul_left_cancel₀ (h.nz j) (congrFun (congrArg Subtype.val he) j)
  obtain ⟨w, hw⟩ := LinearMap.surjective_of_injective hi ⟨v, hv⟩
  exact ⟨w.val, w.property, congrArg Subtype.val hw⟩

/-- Apply the commutator with a derivation to the inverse transport of v. -/
theorem Rotation.diagonal (h : Rotation K z σ c) (A : Realization) (hK : Rigid K)
    (D : Der) (v) (hv : v ∈ velocities K z) :
    (fun i => D (c i) / c i * v i) ∈ velocities K z := by
  obtain ⟨w, hw, rfl⟩ := h.backward A hK v hv
  have hd := derivative_velocity A hK h.controlled D hv
  have he := h.forward A hK _ (derivative_velocity A hK h.controlled D hw)
  convert (velocities K z).sub_mem hd he using 1
  funext i
  change D (c i) / c i * (c i * w (σ i)) =
    D (c i * w (σ i)) - c i * D (w (σ i))
  rw [← mul_assoc, div_mul_cancel₀ _ (h.nz i), D.leibniz, smul_eq_mul, smul_eq_mul]
  ring

theorem Rotation.full (h : Rotation K z σ c) (A : Realization) (hK : Rigid K)
    (sep : Separated c) (ha : ∀ i, Active (velocities K z) i) : velocities K z = ⊤ := by
  apply top_of_separates _ ha
  intro i j hij
  obtain ⟨D, hd⟩ := sep i j hij
  exact ⟨_, hd, h.diagonal A hK D⟩

theorem Rotation.prev_active (h : Rotation K z σ c) (A : Realization) (hK : Rigid K)
    (i : ι) (ha : Active (velocities K z) (σ i)) : Active (velocities K z) i := by
  obtain ⟨v, hv, hi⟩ := ha
  exact ⟨_, h.forward A hK _ hv, mul_ne_zero (h.nz i) hi⟩

/-- A nonempty invariant support on a single cycle is the entire cycle. -/
theorem cycle_propagate {n : ℕ} {p : Fin n → Prop}
    (h : ∀ i, p (finRotate n i) → p i) (j : Fin n) (hj : p j) (i : Fin n) : p i := by
  let : NeZero n := i.neZero
  have loop (k : ℕ) (u : Fin n) (e : p ((finRotate n)^[k] u)) : p u := by
    induction k generalizing u with
    | zero => exact e
    | succ k ih => exact h u (ih _ (by simpa only [Function.iterate_succ_apply] using e))
  apply loop (j - i).val
  rw [← finCycle_eq_finRotate_iterate, finCycle_apply, add_sub_cancel]
  exact hj

theorem Rotation.dichotomy {n : ℕ} {x d : Fin n → ℂ}
    (h : Rotation K x (finRotate n) d) (A : Realization) (hK : Rigid K)
    (sep : Separated d) : velocities K x = ⊥ ∨ velocities K x = ⊤ := by
  by_cases ha : ∃ i, Active (velocities K x) i
  · obtain ⟨i, hi⟩ := ha
    exact .inr (h.full A hK sep (cycle_propagate (h.prev_active A hK) i hi))
  · left
    apply eq_bot_iff.mpr
    intro v hv
    rw [Submodule.mem_bot]
    exact funext fun i => Classical.byContradiction fun hv' => ha ⟨i, v, hv, hv'⟩

end ExpRel
