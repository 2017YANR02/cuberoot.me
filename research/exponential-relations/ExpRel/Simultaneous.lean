import ExpRel.Joint
import ExpRel.OrbitLinks
import ExpRel.HeightLinks
import ExpRel.Classification

/-! # Simultaneous independence, including shared values

There is no disjointness assumption. Repetitions are removed by indexing
the conclusion by a subset of the complex numbers.
-/

namespace ExpRel
open ExponentMap

def CycleOrHeight {n : ℕ} [NeZero n] (M : ExponentMap (Fin n)) : Prop :=
  (∃ σ : Equiv.Perm (Fin n), M = shift σ) ∨ (2 ≤ n ∧ M = heightMap n)

theorem joint_heights_cycles {ι : Type} [Finite ι] {n : ι → ℕ} [∀ i, NeZero (n i)]
    {K : Base} {z : ∀ i, Fin (n i) → ℂ} {M : ∀ i, ExponentMap (Fin (n i))}
    (A : Realization) (hK : Rigid K) (h : ∀ i, Monomial K (z i) (M i))
    (kind : ∀ i, CycleOrHeight (M i)) (hi : ∀ i, AlgebraicIndependent K (z i)) :
    AlgebraicIndependent K (fun x : Set.range (fun p : Σ i, Fin (n i) => z p.1 p.2) => x.val) := by
  have ht (i) := top_of_ai (hi i)
  apply joint_of_links_equal A hK h ht
  intro a b i j e
  have ha := h a
  have hb := h b
  rcases kind a with ⟨σ, hσ⟩ | ⟨na, ea⟩
  · rw [hσ] at ha
    rcases kind b with ⟨τ, hτ⟩ | ⟨nb, eb⟩
    · rw [hτ] at hb
      exact cycle_link_eq ha hb A hK (ht a) e
    · rw [eb] at hb
      exact (height_cycle_unlinked hb ha A hK (ht b) nb j i e.symm).elim
  · rw [ea] at ha
    rcases kind b with ⟨τ, hτ⟩ | ⟨nb, eb⟩
    · rw [hτ] at hb
      exact (height_cycle_unlinked ha hb A hK (ht a) na i j e).elim
    · rw [eb] at hb
      exact height_link_eq ha hb A hK (ht a) (ht b) e

end ExpRel
