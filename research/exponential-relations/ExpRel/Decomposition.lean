import ExpRel.Prefix
import ExpRel.ActiveRank
import ExpRel.Classification
import ExpRel.Trdeg

/-! # The intrinsic rank of every height block -/

namespace ExpRel
open IntermediateField

/-- Unless the whole tuple was old, the initial segment of length r is a
transcendence basis, generates the full argument field, and is a height
block in its own right. All subsequent arguments occur at prescribed slots. -/
theorem height_decomposition {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ}
    (A : Realization) (hK : Rigid K) (g : Monomial K t (heightMap m)) :
    (∀ j, t j ∈ K) ∨
    ∃ (n : ℕ) (_nz : NeZero n) (hle : n ≤ m),
      let z := fun i : Fin n => t (Fin.castLE hle i)
      Monomial K z (@heightMap n _nz) ∧ AlgebraicIndependent K z ∧
      adjoin K (Set.range t) = adjoin K (Set.range z) ∧
      Algebra.trdeg K (adjoin K (Set.range t)) = (n : Cardinal) ∧
      (n+1) ∣ (m+1) ∧
      (∀ j : Fin m, ∀ i : Fin n, j.val % (n+1) = i.val → t j = z i) ∧
      (∀ j : Fin m, j.val % (n+1) = n → t j ∈ K) ∧
      (Function.Injective t → n = m) := by
  by_cases ha : Active (velocities K t) 0
  · right
    obtain ⟨n, nz, hle, hz, hac⟩ := active_prefix g ha
    let z := fun i : Fin n => t (Fin.castLE hle i)
    have ht : velocities K z = ⊤ := full_of_active_height hz A hK hac
    have hai := ai_of_top ht
    have e : Linked (z 0) (t 0) := .refl _
    obtain ⟨d, p, r, u⟩ := height_pattern (K := K) e
      (height_match_row hz g A hK ht e) (height_match_inactive hz g A hK ht e)
    have old (j : Fin m) (hj : j.val % (n+1) = n) : t j ∈ K :=
      inactive_mem A hK g.controlled (r j hj)
    have ef : adjoin K (Set.range t) = adjoin K (Set.range z) := by
      apply le_antisymm
      · apply adjoin_le_iff.mpr
        rintro _ ⟨j, rfl⟩
        have l : j.val % (n + 1) < n + 1 := Nat.mod_lt _ (Nat.succ_pos n)
        by_cases hj : j.val % (n+1) = n
        · exact (adjoin K (Set.range z)).algebraMap_mem (⟨t j, old j hj⟩ : K)
        · exact subset_adjoin K _ ⟨⟨j.val % (n+1), by omega⟩, (p j _ rfl).symm⟩
      · apply adjoin_le_iff.mpr
        rintro _ ⟨i, rfl⟩
        exact subset_adjoin K _ ⟨Fin.castLE hle i, rfl⟩
    exact ⟨n, nz, hle, hz, hai, ef, by rw [ef]; exact trdeg_tuple hai, d, p, old, u⟩
  · exact .inl fun j => inactive_mem A hK g.controlled fun hj =>
      ha (height_anchor g A hK j hj)

end ExpRel
