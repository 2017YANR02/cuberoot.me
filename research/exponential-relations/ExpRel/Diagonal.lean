import Mathlib

namespace ExpRel

/-- A subspace with full coordinate support is the entire space if the diagonal
operators preserving it separate every pair of coordinates. -/
theorem top_of_separates {ι : Type} [Finite ι] (U : Submodule ℂ (ι → ℂ))
    (h : ∀ i, ∃ v ∈ U, v i ≠ 0)
    (hs : ∀ i j, i ≠ j → ∃ c : ι → ℂ, c i ≠ c j ∧ ∀ v ∈ U, (fun k => c k * v k) ∈ U) :
    U = ⊤ := by
  classical
  let := Fintype.ofFinite ι
  -- Subtract a scalar operator to kill one more coordinate while preserving the pivot.
  have isolate (i : ι) (s : Finset ι) (hi : i ∉ s) :
      ∃ v ∈ U, v i ≠ 0 ∧ ∀ j ∈ s, v j = 0 := by
    induction s using Finset.induction_on with
    | empty =>
      obtain ⟨v, hv, hvi⟩ := h i
      exact ⟨v, hv, hvi, by simp⟩
    | @insert j s _ ih =>
      rw [Finset.mem_insert, not_or] at hi
      obtain ⟨v, hv, hvi, hz⟩ := ih hi.2
      obtain ⟨c, hc, hcU⟩ := hs i j hi.1
      refine ⟨_, U.sub_mem (hcU v hv) (U.smul_mem (c j) hv), ?_, ?_⟩
      · change c i * v i - c j * v i ≠ 0
        rw [← sub_mul]
        exact mul_ne_zero (sub_ne_zero.mpr hc) hvi
      · intro k hk
        change c k * v k - c j * v k = 0
        rcases Finset.mem_insert.mp hk with rfl | hk
        · exact sub_self _
        · simp [hz k hk]
  choose v hv hne hz using fun i => isolate i (Finset.univ.erase i) (Finset.notMem_erase i _)
  refine eq_top_iff.mpr fun w _ => ?_
  have hw : w = ∑ i, (w i / v i i) • v i := by
    ext j
    rw [Finset.sum_apply, Finset.sum_eq_single j]
    · exact (div_mul_cancel₀ _ (hne j)).symm
    · intro i _ hij
      simp [hz i j (Finset.mem_erase.mpr ⟨hij.symm, Finset.mem_univ _⟩)]
    · simp
  rw [hw]
  exact U.sum_mem fun i _ => U.smul_mem _ (hv i)

end ExpRel
