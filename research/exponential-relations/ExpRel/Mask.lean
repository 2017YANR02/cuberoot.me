import ExpRel.Monomial

/-! # Coordinate classes of monomial systems

The transfer operator on velocities is invertible on its invariant subspace.
Commuting it with field derivations separates the classes of coordinates
with identical logarithmic differentials.
-/

namespace ExpRel

variable {ι : Type} [Finite ι] {K : Base} {z : ι → ℂ} {M : ExponentMap ι}

theorem Monomial.forward (h : Monomial K z M) (A : Realization) (hK : Rigid K)
    (v : ι → ℂ) (hv : v ∈ velocities K z) :
    M.B (fun i => v i / z i) ∈ velocities K z := by
  obtain ⟨D, hd, e⟩ := mem_velocities.mp hv
  have hh := log_velocity A hK h.controlled D hd
  rw [h.law D hd] at hh
  simp_rw [e] at hh
  exact hh

/-- The transfer is onto the velocity subspace, by finite dimensionality. -/
theorem Monomial.backward (h : Monomial K z M) (A : Realization) (hK : Rigid K)
    (v : ι → ℂ) (hv : v ∈ velocities K z) :
    ∃ w ∈ velocities K z, M.B (fun i => w i / z i) = v := by
  let L : Module.End ℂ (ι → ℂ) := {
    toFun w i := w i / z i
    map_add' _ _ := funext fun _ => add_div _ _ _
    map_smul' _ _ := funext fun _ => mul_div_assoc _ _ _ }
  have hi : Function.Injective (M.B.comp L) := by
    intro u w e
    have hu : L u = L w := M.inj e
    exact funext fun i => (div_left_inj' (h.nz i)).mp (congrFun hu i)
  let T : Module.End ℂ (velocities K z) := (M.B.comp L).restrict (h.forward A hK)
  have hj : Function.Injective T :=
    fun _ _ e => Subtype.ext (hi (congrArg Subtype.val e))
  obtain ⟨w, hw⟩ := LinearMap.surjective_of_injective hj ⟨_, hv⟩
  exact ⟨w.val, w.property, congrArg Subtype.val hw⟩

private theorem Monomial.reflect (h : Monomial K z M) (A : Realization) (hK : Rigid K)
    (v : ι → ℂ) (hv : M.B (fun i => v i / z i) ∈ velocities K z) :
    v ∈ velocities K z := by
  obtain ⟨w, hw, he⟩ := h.backward A hK _ hv
  have e : w = v := funext fun i => (div_left_inj' (h.nz i)).mp (congrFun (M.inj he) i)
  exact e ▸ hw

/-- Differentiating the transform and subtracting the transform of the derivative
recovers coordinatewise multiplication by logarithmic velocities. -/
theorem Monomial.diagonal (h : Monomial K z M) (A : Realization) (hK : Rigid K)
    (D : Der) (v : ι → ℂ) (hv : v ∈ velocities K z) :
    (fun i => D (z i) / z i * v i) ∈ velocities K z := by
  have hd := derivative_velocity A hK h.controlled D (h.forward A hK v hv)
  rw [M.commute] at hd
  have he := h.forward A hK _ (derivative_velocity A hK h.controlled D hv)
  apply h.reflect A hK
  convert (velocities K z).sub_mem he hd using 1
  rw [← map_sub]
  apply congrArg M.B
  funext i
  rw [Pi.sub_apply, D.leibniz_div, smul_eq_mul, smul_eq_mul, smul_eq_mul]
  field_simp [h.nz i]
  ring

/-- Retain exactly the coordinates linked to one active coordinate, and set
the remaining coordinates to zero. The result is a velocity over the base. -/
theorem Monomial.mask (h : Monomial K z M) (A : Realization) (hK : Rigid K)
    (i : ι) (ha : Active (velocities K z) i) :
    ∃ v ∈ velocities K z, (∀ j, Linked (z i) (z j) → v j = z j) ∧
      (∀ j, ¬ Linked (z i) (z j) → v j = 0) := by
  classical
  let := Fintype.ofFinite ι
  let U := velocities K z
  have isolate (s : Finset ι) :
      ∃ v ∈ U, v i ≠ 0 ∧ ∀ j ∈ s, ¬ Linked (z i) (z j) → v j = 0 := by
    induction s using Finset.induction_on with
    | empty =>
      obtain ⟨v, hv, hi⟩ := ha
      exact ⟨v, hv, hi, by simp⟩
    | @insert j s _ ih =>
      obtain ⟨v, hv, hi, hz⟩ := ih
      by_cases hj : Linked (z i) (z j)
      · exact ⟨v, hv, hi, fun k hk nk => hz k
          ((Finset.mem_insert.mp hk).resolve_left (fun e => nk (e.symm ▸ hj))) nk⟩
      obtain ⟨D, hd⟩ := not_forall.mp hj
      refine ⟨_, U.sub_mem (h.diagonal A hK D v hv) (U.smul_mem (D (z j) / z j) hv), ?_, ?_⟩
      · change D (z i) / z i * v i - D (z j) / z j * v i ≠ 0
        rw [← sub_mul]
        exact mul_ne_zero (sub_ne_zero.mpr hd) hi
      · intro k hk nk
        change D (z k) / z k * v k - D (z j) / z j * v k = 0
        rcases Finset.mem_insert.mp hk with rfl | hk
        · exact sub_self _
        · simp [hz k hk nk]
  obtain ⟨v, hv, hi, hz⟩ := isolate Finset.univ
  let w := (z i / v i) • v
  have hw : w ∈ U := U.smul_mem _ hv
  have hwi : w i = z i := div_mul_cancel₀ _ hi
  refine ⟨w, hw, ?_, ?_⟩
  · intro j hj
    obtain ⟨E, _, he⟩ := mem_velocities.mp hw
    have e := hj E
    rw [he, he, hwi, div_self (h.nz i)] at e
    exact div_eq_one_iff_eq (h.nz j) |>.mp e.symm
  · intro j hj
    simp [w, hz j (Finset.mem_univ _) hj]

end ExpRel
