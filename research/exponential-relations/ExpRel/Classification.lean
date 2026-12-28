import ExpRel.Entry
import ExpRel.HeightMatch
import ExpRel.HeightNoCycle
import ExpRel.Pattern
import ExpRel.Unweighted

/-! # Classification of the step first creating a height dependence -/

namespace ExpRel
open ExponentMap IntermediateField OAI.NumberTheory.Transcendence.FieldDerivation

variable {n m : ℕ} {K L : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}

theorem top_of_ai {ι : Type} {x : ι → ℂ} (h : AlgebraicIndependent K x) :
    velocities K x = ⊤ := by
  apply eq_top_iff.mpr
  intro v _
  obtain ⟨D, hd⟩ := derivation_of_independent h v
  exact ⟨D.restrictScalars ℚ, fun a ha => D.map_algebraMap ⟨a, ha⟩, hd⟩

/-- A stationary single coordinate belongs to the old field itself. -/
theorem inactive_mem {ι : Type} [Finite ι] {x : ι → ℂ} (A : Realization) (hK : Rigid K)
    (hc : Controlled K x) {i : ι} (hi : ¬ Active (velocities K x) i) : x i ∈ K := by
  change x i ∈ K.toSubalgebra.toSubmodule
  apply (Subspace.forall_mem_dualAnnihilator_apply_eq_zero_iff _ _).mp
  intro φ hφ
  let f := (algebraMap ℚ ℂ).toAddMonoidHom.comp φ.toAddMonoidHom
  have hf (u : ℂ) (hu : u ∈ K) : f u = 0 := by
    change algebraMap ℚ ℂ (φ u) = 0
    rw [(Submodule.mem_dualAnnihilator _).mp hφ u hu, map_zero]
  by_contra hn
  exact hi ⟨_, additive_velocity A hK hc f hf,
    (map_ne_zero_iff (algebraMap ℚ ℂ) (algebraMap ℚ ℂ).injective).mpr hn⟩

variable [NeZero n]

/-- The irreducibility argument after base change only needs the logarithmic
height law and independence over the former base, even for weighted targets. -/
theorem height_collapse (h : Monomial K z (heightMap n)) (A : Realization)
    (ht : velocities K z = ⊤) (hle : K ≤ L) (hL : Rigid L)
    (hd : ¬ AlgebraicIndependent L z) : velocities L z = ⊥ := by
  have g := h.mono hle
  apply eq_bot_iff.mpr
  intro v hv
  rw [Submodule.mem_bot]
  funext i
  by_contra hi
  have ha := height_anchor g A hL i ⟨v, hv, hi⟩
  obtain ⟨w, hw, hin, hout⟩ := g.mask A hL 0 ha
  have hr := g.forward A hL w hw
  have hr' (j : Fin n) :
      (heightMap n).B (fun k => w k / z k) j = -1 := by
    rw [heightMap_apply, hin 0 (.refl _), div_self (h.nz 0)]
    split
    · exact zero_sub _
    next hj =>
      rw [hout _ (fun e => hj (top_unlinked ht h.nz e).symm), zero_div, zero_sub]
  apply hd
  apply ai_of_top
  apply top_of_separates
  · exact fun j => ⟨_, hr, (hr' j) ▸ neg_ne_zero.mpr one_ne_zero⟩
  · intro i j hij
    obtain ⟨D, hD⟩ := not_forall.mp (show ¬ Linked (z i) (z j) from
      fun e => hij (top_unlinked ht h.nz e))
    exact ⟨_, hD, g.diagonal A hL D⟩

/-- Every supplying height tuple consists of copies of the target in order,
separated by one old argument between successive copies. No extra coordinate
is allowed at either end. -/
theorem height_classification [NeZero m] (A : Realization) (hK : Rigid K)
    (h : Monomial K z (heightMap n)) (hz : AlgebraicIndependent K z)
    (hs : Step K L t) (hd : ¬ AlgebraicIndependent L z) (g : Monomial K t (heightMap m)) :
    (n + 1) ∣ (m + 1) ∧
    (∀ j : Fin m, ∀ i : Fin n, j.val % (n + 1) = i.val → t j = z i) ∧
    (∀ j : Fin m, j.val % (n + 1) = n → t j ∈ K) ∧
    (Function.Injective t → n = m) := by
  have ht := top_of_ai hz
  have hb := height_collapse h A ht hs.le (hs.rigid hK) hd
  have e := height_match_anchor h g A hK hs ht hb
  obtain ⟨d, p, r, u⟩ := height_pattern (K := K) e (height_match_row h g A hK ht e)
    (height_match_inactive h g A hK ht e)
  exact ⟨d, p, fun j hj => inactive_mem A hK g.controlled (r j hj), u⟩

theorem height_entry (A : Realization) (hK : Rigid K)
    (h : Monomial K z (heightMap n)) (hz : AlgebraicIndependent K z)
    (hs : Step K L t) (hd : ¬ AlgebraicIndependent L z) (hn : 2 ≤ n) :
    n ≤ m ∧ (∀ i, z i ∈ Submodule.span ℚ ((K : Set ℂ) ∪ Set.range t)) ∧
    (n = m → K.adjoinSet (Set.range t) = K.adjoinSet (Set.range z)) ∧
    ¬ Monomial K t (shift (finRotate m)) := by
  have ht := top_of_ai hz
  have hb := height_collapse h A ht hs.le (hs.rigid hK) hd
  exact ⟨by simpa using width_bound hs ht hb,
    hs.contains_span A hK h.controlled hb,
    fun e => exact_shape A hK h.controlled hs ht hb ((Fintype.card_fin _).trans e),
    fun g => exclude_cycle h g A hK hs ht hb hn⟩

/-- Under the unweighted recurrence even repeated coordinates of the supplier
are harmless whenever the exponential of the target endpoint differs from one. -/
theorem unweighted_exclusivity [NeZero m] {Y W : ℂ} (A : Realization) (hK : Rigid K)
    (hY : Y ∈ K) (hW : W ∈ K) (hy : Complex.exp Y ≠ 1)
    (nz : ∀ i, z i ≠ 0) (nt : ∀ j, t j ≠ 0)
    (ez : ∀ i, z 0 * Complex.exp (z i) = if finRotate n i = 0 then Y else z (finRotate n i))
    (et : ∀ j, t 0 * Complex.exp (t j) = if finRotate m j = 0 then W else t (finRotate m j))
    (hz : AlgebraicIndependent K z) (hs : Step K L t) (hd : ¬ AlgebraicIndependent L z) :
    n = m ∧ Y = W ∧ ∀ j : Fin m, ∀ i : Fin n, j.val = i.val → t j = z i := by
  obtain ⟨d, p, _, _⟩ := height_classification A hK (height_law hY nz ez) hz hs hd
    (height_law hW nt et)
  exact unweighted_unique (nz 0) hy ez et d p

end ExpRel
