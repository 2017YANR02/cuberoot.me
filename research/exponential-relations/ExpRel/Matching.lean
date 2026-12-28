import ExpRel.Mask
import ExpRel.Height
import ExpRel.Hierarchy
import ExpRel.LinearCycles

/-! # When one monomial block can supply another

A linked coordinate is forced in the supplying block for each active target
coordinate. Evaluating both exponent maps on the same class then compares
the corresponding rows without factorization or a genericity assumption.
-/

namespace ExpRel
open ExponentMap
variable {ι κ : Type} {z : ι → ℂ} {u : κ → ℂ} {K L : Base}
    {M : ExponentMap ι} {N : ExponentMap κ} {σ : Equiv.Perm ι}

theorem Linked.of_equal {x y : ℂ} (h : x = y) : Linked x y := h ▸ Linked.refl x

theorem shift_law (hn : ∀ i, z i ≠ 0)
    (r : Rotation K z σ (fun i => (z (σ i))⁻¹)) : Monomial K z (shift σ) := by
  refine ⟨hn, fun D hd => funext fun i => ?_⟩
  change D (Complex.exp (z i)) / Complex.exp (z i) = D (z (σ i)) / z (σ i)
  rw [r.law D hd, div_eq_inv_mul (D (z (σ i)))]

theorem top_active (ht : velocities K z = ⊤) (i : ι) : Active (velocities K z) i :=
  ⟨fun _ => 1, by rw [ht]; trivial, one_ne_zero⟩

theorem top_unlinked (ht : velocities K z = ⊤) (hn : ∀ i, z i ≠ 0)
    {i j : ι} (he : Linked (z i) (z j)) : i = j := by
  classical
  by_contra hij
  let v : ι → ℂ := fun k => if k = i then z i else 0
  obtain ⟨D, _, hD⟩ := mem_velocities.mp (show v ∈ velocities K z by rw [ht]; trivial)
  have h := he D
  rw [hD, hD] at h
  simp [v, Ne.symm hij, hn i] at h

theorem Linked.active {i : ι} {j : κ} (ha : Active (velocities K z) i)
    (h : Linked (z i) (u j)) (hi : z i ≠ 0) : Active (velocities K u) j := by
  obtain ⟨v, hv, vi⟩ := ha
  obtain ⟨D, hd, he⟩ := mem_velocities.mp hv
  refine ⟨fun l => D (u l), ⟨D, hd, fun _ => rfl⟩, fun hz => ?_⟩
  change D (u j) = 0 at hz
  have e := h D
  rw [he, hz, zero_div] at e
  exact div_ne_zero vi hi e

variable [Finite ι] [Finite κ]

/-- A logarithmic velocity vector equal to the indicator of one class. -/
theorem Monomial.indicator (h : Monomial K z M) (A : Realization) (hK : Rigid K)
    (i : ι) (ha : Active (velocities K z) i) :
    ∃ D : Der, Kills D K ∧
      (∀ j, Linked (z i) (z j) → D (z j) / z j = 1) ∧
      (∀ j, ¬ Linked (z i) (z j) → D (z j) / z j = 0) := by
  obtain ⟨v, hv, a, b⟩ := h.mask A hK i ha
  obtain ⟨D, hd, e⟩ := mem_velocities.mp hv
  exact ⟨D, hd, fun j hj => by rw [e, a j hj, div_self (h.nz j)],
    fun j hj => by rw [e, b j hj, zero_div]⟩

omit [Finite ι] [Finite κ] in
theorem active_left (u : κ → ℂ) {i : ι} (ha : Active (velocities K z) i) :
    Active (velocities K (Sum.elim z u)) (Sum.inl i) := by
  obtain ⟨v, hv, vi⟩ := ha
  obtain ⟨D, hd, he⟩ := mem_velocities.mp hv
  exact ⟨D ∘ Sum.elim z u, ⟨D, hd, fun _ => rfl⟩, fun hi => vi ((he i).symm.trans hi)⟩

/-- Transport a relation between two rows using a common velocity vector. -/
theorem Monomial.row (h : Monomial K z M) (g : Monomial K u N)
    (A : Realization) (hK : Rigid K) {i : ι} {j : κ} (e : Linked (z i) (u j))
    (D : Der) (hd : Kills D K) :
    M.B (fun l => D (z l) / z l) i / z i = N.B (fun l => D (u l) / u l) j / u j := by
  have v := log_velocity A hK (h.pair g).controlled D hd
  obtain ⟨E, _, he⟩ := mem_velocities.mp v
  have eq := e E
  rw [← h.law D hd, ← g.law D hd]
  exact (congrArg (fun x => x / z i) (he (.inl i)).symm).trans
    (eq.trans (congrArg (fun x => x / u j) (he (.inr j))))

theorem Monomial.matching {m : ℕ} {t : Fin m → ℂ} {P : ExponentMap (Fin m)}
    (h : Monomial K z M) (g : Monomial K t P) (A : Realization) (hK : Rigid K)
    (hs : Step K L t) (ht : velocities K z = ⊤) (hb : velocities L z = ⊥)
    (i : ι) : ∃ j, Linked (z i) (t j) := by
  by_contra! hfail
  obtain ⟨v, hv, a, b⟩ := (h.pair g).mask A hK (.inl i) (active_left t (top_active ht i))
  obtain ⟨D, hd, e⟩ := mem_velocities.mp hv
  have hv0 (j) : D (t j) = 0 := (e (.inr j)).trans (b _ (hfail j))
  have hl : Kills D L := hs.kill D hd fun j => by
    rw [defect, hv0, g.controlled D hd hv0, zero_div, sub_zero]
  have v' : (fun j => D (z j)) ∈ velocities L z := ⟨D, hl, fun _ => rfl⟩
  rw [hb, Submodule.mem_bot] at v'
  exact h.nz i (((e (.inl i)).trans (a _ (Linked.refl _))).symm.trans (congrFun v' i))

end ExpRel
