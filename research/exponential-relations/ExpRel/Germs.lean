import Mathlib

/-! # A field-theoretic step for blocks of germs

This module uses only Mathlib. The hypotheses on the exponent subspace
and the algebraic independence of the new cycle are explicit inputs.
No exponential structure on the ambient field is required.
-/

namespace ExpRel
open Submodule Set

variable {Ω : Type*} [Field Ω] [CharZero Ω] {K : IntermediateField ℚ Ω}
  {n : ℕ} {z t : Fin n → Ω} {E : Submodule ℚ Ω}

private theorem mod_span (E : Submodule ℚ Ω) (s : Set Ω) (x : Ω) :
    E.mkQ x ∈ span ℚ (E.mkQ '' s) ↔ x ∈ span ℚ ((E : Set Ω) ∪ s) := by
  rw [← Submodule.map_span, ← Submodule.mem_comap, Submodule.comap_map_mkQ,
    Submodule.sup_span]

/-- Algebraic independence excludes affine rational relations modulo
any rational subspace of the coefficient field. -/
theorem germ_independent_mod (hz : AlgebraicIndependent K z) (hE : (E : Set Ω) ⊆ K) :
    LinearIndependent ℚ (E.mkQ ∘ z) := by
  apply linearIndependent_iff_notMem_span.mpr
  intro i hi
  rw [Function.comp_apply, Set.image_comp, mod_span] at hi
  let P := Algebra.adjoin K (z '' (univ \ {i}))
  have hle : span ℚ ((E : Set Ω) ∪ z '' (univ \ {i})) ≤
      (P.restrictScalars ℚ).toSubmodule := by
    apply Submodule.span_le.mpr
    rintro x (hx | hx)
    · exact P.algebraMap_mem ⟨x, hE hx⟩
    · exact Algebra.subset_adjoin hx
  exact hz.transcendental_adjoin (s := univ \ {i}) (i := i) (by simp)
    (isAlgebraic_algebraMap (⟨z i, hle hi⟩ : P))

private theorem span_adjoin_le (hE : (E : Set Ω) ⊆ K) (t : Fin n → Ω) :
    span ℚ ((E : Set Ω) ∪ range t) ≤
      ((IntermediateField.adjoin K (range t)).restrictScalars ℚ).toSubalgebra.toSubmodule := by
  apply Submodule.span_le.mpr
  rintro x (hx | hx)
  · exact (IntermediateField.adjoin K (range t)).algebraMap_mem ⟨x, hE hx⟩
  · exact IntermediateField.subset_adjoin K _ hx

/-- For a block with as many arguments as new independent coordinates,
both tuples generate the same rational span modulo the old exponent
space E, and exactly the same field over K. -/
theorem germ_exponent_shape (hz : AlgebraicIndependent K z) (hE : (E : Set Ω) ⊆ K)
    (ht : ∀ i, z i ∈ span ℚ ((E : Set Ω) ∪ range t)) :
    span ℚ ((E : Set Ω) ∪ range z) = span ℚ ((E : Set Ω) ∪ range t) ∧
    IntermediateField.adjoin K (range z) = IntermediateField.adjoin K (range t) := by
  have hq : span ℚ (range (E.mkQ ∘ z)) = span ℚ (range (E.mkQ ∘ t)) := by
    have := Module.Finite.span_of_finite ℚ (Set.finite_range (E.mkQ ∘ t))
    apply Submodule.eq_of_le_of_finrank_le
    · apply Submodule.span_le.mpr
      rintro _ ⟨i, rfl⟩
      rw [Set.range_comp]
      exact (mod_span E _ _).mpr (ht i)
    · rw [finrank_span_eq_card (germ_independent_mod hz hE)]
      exact finrank_range_le_card _
  have hs := congrArg (Submodule.comap E.mkQ) hq
  simp only [Set.range_comp, ← Submodule.map_span, Submodule.comap_map_mkQ,
    Submodule.sup_span] at hs
  refine ⟨hs, le_antisymm (IntermediateField.adjoin_le_iff.mpr ?_)
    (IntermediateField.adjoin_le_iff.mpr ?_)⟩
  · intro x hx
    apply span_adjoin_le hE t
    rw [← hs]
    exact subset_span (.inr hx)
  · intro x hx
    apply span_adjoin_le hE z
    rw [hs]
    exact subset_span (.inr hx)

/-- The same conclusion if the translations are only known to lie in K. -/
theorem germ_shape (hz : AlgebraicIndependent K z)
    (ht : ∀ i, z i ∈ span ℚ ((K : Set Ω) ∪ range t)) :
    span ℚ ((K : Set Ω) ∪ range z) = span ℚ ((K : Set Ω) ∪ range t) ∧
    IntermediateField.adjoin K (range z) = IntermediateField.adjoin K (range t) :=
  germ_exponent_shape (E := K.toSubalgebra.toSubmodule) hz (fun _ h => h) ht

end ExpRel
