import ExpRel.Transfer
import ExpRel.Rank

/-! # Exact recovery of the argument space of a block

A constraint on all exponential defects gives membership in a rational
linear span, without taking an algebraic closure. At the minimum width
the two tuples impose equivalent constraints.
-/

namespace ExpRel
open IntermediateField

variable {ι κ : Type} {K L : Base} {m : ℕ} {t : Fin m → ℂ} {z : ι → ℂ}

/-- Rational separation, using the realization of arbitrary additive defects. -/
theorem mem_span_of_defect (A : Realization) (hK : Rigid K) {u : κ → ℂ} {x : ℂ}
    (h : ∀ D : Der, Kills D K → (∀ j, defect D (u j) = 0) → defect D x = 0) :
    x ∈ Submodule.span ℚ ((K : Set ℂ) ∪ Set.range u) := by
  refine (Subspace.forall_mem_dualAnnihilator_apply_eq_zero_iff _ _).mp fun f hf => ?_
  have hf' := (Submodule.mem_dualAnnihilator _).mp hf
  obtain ⟨D, hd⟩ := A ((algebraMap ℚ ℂ).toAddMonoidHom.comp f.toAddMonoidHom)
  have hzero (y : ℂ) (hy : y ∈ (K : Set ℂ) ∪ Set.range u) : defect D y = 0 := by
    rw [hd]
    change algebraMap ℚ ℂ (f y) = 0
    rw [hf' y (Submodule.subset_span hy), map_zero]
  have hD := hK D fun y hy => hzero y (.inl hy)
  apply (algebraMap ℚ ℂ).injective
  rw [map_zero]
  exact (hd x).symm.trans (h D hD fun j => hzero (u j) (.inr ⟨j, rfl⟩))

private theorem span_in_adjoin {u : κ → ℂ} {x : ℂ}
    (h : x ∈ Submodule.span ℚ ((K : Set ℂ) ∪ Set.range u)) :
    x ∈ K.adjoinSet (Set.range u) := by
  have hle : Submodule.span ℚ ((K : Set ℂ) ∪ Set.range u) ≤
      (K.adjoinSet (Set.range u)).toSubalgebra.toSubmodule := by
    apply Submodule.span_le.mpr
    exact fun y hy => hy.elim (fun h => le_adjoinSet _ _ h) (fun h => subset_adjoinSet K (Set.range u) h)
  exact hle h

/-- If adjoining a block fixes a controlled tuple, that tuple already
belongs to the rational span of the arguments together with the base. -/
theorem Step.contains_span (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (hs : Step K L t) (hb : velocities L z = ⊥) (i : ι) :
    z i ∈ Submodule.span ℚ ((K : Set ℂ) ∪ Set.range t) := by
  apply mem_span_of_defect A hK
  intro D hD hdt
  have hv : (fun j => D (z j)) ∈ velocities L z :=
    mem_velocities.mpr ⟨D, hs.kill D hD hdt, fun _ => rfl⟩
  rw [hb, Submodule.mem_bot] at hv
  have h0 : ∀ j, D (z j) = 0 := congrFun hv
  rw [defect, h0, hz D hD h0 i, zero_div, sub_zero]

theorem Step.contains (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (hs : Step K L t) (hb : velocities L z = ⊥) (i : ι) :
    z i ∈ K.adjoinSet (Set.range t) :=
  span_in_adjoin (hs.contains_span A hK hz hb i)

/-- At critical width the arguments of both tuples span exactly the
same rational vector space modulo the base. -/
theorem exact_span [Fintype ι] (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (hs : Step K L t) (ht : velocities K z = ⊤) (hb : velocities L z = ⊥)
    (hm : Fintype.card ι = m) :
    Submodule.span ℚ ((K : Set ℂ) ∪ Set.range t) =
      Submodule.span ℚ ((K : Set ℂ) ∪ Set.range z) := by
  apply le_antisymm
  · apply Submodule.span_le.mpr
    rintro x (hx | ⟨j, rfl⟩)
    · exact Submodule.subset_span (.inl hx)
    apply mem_span_of_defect A hK
    intro D hD hd
    have h : (⟨D, hD⟩ : fixedDer K) ∈ (evaluate K z).ker := by
      rw [(transfer A hK hz).2, LinearMap.mem_ker]
      exact funext hd
    exact defect_zero_of_sharp_width hs ht hb hm D hD (congrFun (LinearMap.mem_ker.mp h)) j
  · apply Submodule.span_le.mpr
    rintro x (hx | ⟨i, rfl⟩)
    · exact Submodule.subset_span (.inl hx)
    exact hs.contains_span A hK hz hb i

/-- Equality for the generated argument fields themselves, prior to
any algebraic closure or adjunction of exponential values. -/
theorem exact_shape [Fintype ι] (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (hs : Step K L t) (ht : velocities K z = ⊤) (hb : velocities L z = ⊥)
    (hm : Fintype.card ι = m) :
    K.adjoinSet (Set.range t) = K.adjoinSet (Set.range z) := by
  apply le_antisymm
  · refine adjoinSet_le_iff.mpr ⟨le_adjoinSet .., ?_⟩
    intro x hx
    apply span_in_adjoin
    rw [← exact_span A hK hz hs ht hb hm]
    exact Submodule.subset_span (.inr hx)
  · refine adjoinSet_le_iff.mpr ⟨le_adjoinSet .., ?_⟩
    rintro _ ⟨i, rfl⟩
    exact hs.contains A hK hz hb i

end ExpRel
