import ExpRel.Exclusive

/-! # First entry of a numerical period in an arbitrary tower -/

namespace ExpRel
open IntermediateField ExponentMap
variable {n m : ℕ} {K L : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}

/-- Inactivity forces actual membership, including when the base is not
relatively algebraically closed in the complex numbers. -/
theorem stationary_mem {ι : Type} {x : ι → ℂ} (A : Realization) (hK : Rigid K)
    (hc : Controlled K x) (hb : velocities K x = ⊥) (i : ι) : x i ∈ K := by
  have s : Step K K (Fin.elim0 : Fin 0 → ℂ) :=
    ⟨le_rfl, fun i => Fin.elim0 i, fun _ h _ => h⟩
  simpa only [Set.range_eq_empty, adjoinSet_empty] using s.contains A hK hc hb i

theorem cycle_alternative (A : Realization) (hK : Rigid K)
    (h : Monomial K z (shift (finRotate n))) (hi : Function.Injective z) :
    (∀ i, z i ∈ K) ∨ velocities K z = ⊤ := by
  have r : Rotation K z (finRotate n) (fun i => (z (finRotate n i))⁻¹) :=
    ⟨fun i => inv_ne_zero (h.nz _), fun D hd i => by
      rw [← div_eq_inv_mul]
      exact congrFun (h.law D hd) i⟩
  by_cases he : ∃ i, Active (velocities K z) i
  · obtain ⟨i, hi'⟩ := he
    have ha := cycle_propagate (r.prev_active A hK) i hi'
    exact .inr (r.full A hK (multiplier_separation A hK r h.nz hi ha) ha)
  · left
    apply stationary_mem A hK h.controlled
    refine eq_bot_iff.mpr fun v hv => ?_
    rw [Submodule.mem_bot]
    exact funext fun i => Classical.byContradiction fun hn => he ⟨i, v, hv, hn⟩

/-- Simultaneous entry, exact shape at minimum width, and exclusion of
different cycles and all height blocks. The supplying block need not have
independent coordinates over the old field. -/
theorem first_entry (A : Realization) (hK : Rigid K) (hs : Step K L t)
    (hn : 2 ≤ n) (h : Monomial K z (shift (finRotate n))) (hi : Function.Injective z)
    (hnew : ¬ ∀ i, z i ∈ K) (hd : ¬ AlgebraicIndependent L z) :
    AlgebraicIndependent K z ∧ n ≤ m ∧ (∀ i, z i ∈ K.adjoinSet (Set.range t)) ∧
    (n = m → Submodule.span ℚ ((K : Set ℂ) ∪ Set.range t) =
      Submodule.span ℚ ((K : Set ℂ) ∪ Set.range z) ∧
      K.adjoinSet (Set.range t) = K.adjoinSet (Set.range z)) ∧
    (Monomial K t (shift (finRotate m)) → Function.Injective t →
      n = m ∧ ∃ e : Fin n ≃ Fin m, (∀ i, z i = t (e i)) ∧
        ∀ i, e (finRotate n i) = finRotate m (e i)) ∧
    (∀ [NeZero m], ¬ Monomial K t (heightMap m)) := by
  have ht := (cycle_alternative A hK h hi).resolve_left hnew
  have he := (cycle_alternative A (hs.rigid hK) (h.mono hs.le) hi).resolve_right
    (fun e => hd (ai_of_top e))
  have hb : velocities L z = ⊥ := by
    apply eq_bot_iff.mpr
    intro v hv
    obtain ⟨D, hD, e⟩ := mem_velocities.mp hv
    rw [Submodule.mem_bot]
    exact funext fun i => (e i).symm.trans (hD _ (he i))
  refine ⟨ai_of_top ht, by simpa only [Fintype.card_fin] using width_bound hs ht hb,
    hs.contains A hK h.controlled hb, fun hm => ?_,
    fun g hj => cycle_exclusive h g A hK hs ht hb (by omega) hj,
    fun g => exclude_height h g A hK hs ht hb hn⟩
  exact ⟨exact_span A hK h.controlled hs ht hb ((Fintype.card_fin n).trans hm),
    exact_shape A hK h.controlled hs ht hb ((Fintype.card_fin n).trans hm)⟩

end ExpRel
