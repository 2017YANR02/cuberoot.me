import ExpRel.Tower

/-! # Closure under a further block over the full tower

The definition of a block quantifies over all derivations. We recover finite
support by duality in the space of Kähler differentials. This lets us move
its arguments and any one output to a common finite stage.
-/

noncomputable section
namespace ExpRel

open IntermediateField KaehlerDifferential

section
variable {m n : ℕ} {t : Fin m → ℂ} {K : Base} {x : ℂ}

/-- The linear constraints defining the differential test of a block. -/
private def forms (K : Base) (t : Fin m → ℂ) : Submodule ℂ Ω[ℂ⁄ℚ] :=
  Submodule.span ℂ (D ℚ ℂ '' (K : Set ℂ) ∪
    Set.range (fun i => D ℚ ℂ (t i) - (Complex.exp (t i))⁻¹ • D ℚ ℂ (Complex.exp (t i))))

private theorem forms_mono {L : Base} (h : K ≤ L) : forms K t ≤ forms L t :=
  Submodule.span_mono (Set.union_subset_union_left _ (Set.image_mono h))

private theorem mem_forms :
    D ℚ ℂ x ∈ forms K t ↔ ∀ d : Der, Kills d K → (∀ i, defect d (t i) = 0) → d x = 0 := by
  constructor
  · intro hx d hk ht
    have h : forms K t ≤ LinearMap.ker d.liftKaehlerDifferential := by
      apply Submodule.span_le.mpr
      rintro _ (⟨y, hy, rfl⟩ | ⟨i, rfl⟩)
      · apply LinearMap.mem_ker.mpr
        rw [Derivation.liftKaehlerDifferential_comp_D]
        exact hk y hy
      · apply LinearMap.mem_ker.mpr
        rw [map_sub, map_smul, smul_eq_mul, ← div_eq_inv_mul,
          Derivation.liftKaehlerDifferential_comp_D, Derivation.liftKaehlerDifferential_comp_D]
        exact ht i
    simpa only [LinearMap.mem_ker, Derivation.liftKaehlerDifferential_comp_D] using h hx
  · intro h
    refine (Subspace.forall_mem_dualAnnihilator_apply_eq_zero_iff _ _).mp fun f hf => ?_
    have hz := (Submodule.mem_dualAnnihilator _).mp hf
    apply h (f.compDer (D ℚ ℂ))
    · exact fun y hy => hz _ (Submodule.subset_span (.inl ⟨y, hy, rfl⟩))
    · intro i
      have hi := hz _ (Submodule.subset_span (.inr ⟨i, rfl⟩))
      rw [map_sub, map_smul, smul_eq_mul, ← div_eq_inv_mul] at hi
      exact hi

private theorem finite_forms {ι : Type} [Finite ι] (z : ι → ℂ)
    (h : ∀ i, D ℚ ℂ (z i) ∈ forms (tower n) t) :
    ∃ K : Base, Built n K ∧ ∀ i, D ℚ ℂ (z i) ∈ forms K t := by
  let I := {K : Base // Built n K}
  let : Nonempty I := ⟨⟨⊥, .base⟩⟩
  let F : I → Submodule ℂ Ω[ℂ⁄ℚ] := fun K => forms K.val t
  have hd : Directed (· ≤ ·) F := fun K L =>
    ⟨⟨_, K.property.sup L.property⟩, forms_mono le_sup_left, forms_mono le_sup_right⟩
  have hle : forms (tower n) t ≤ ⨆ K, F K := by
    apply Submodule.span_le.mpr
    rintro _ (⟨y, hy, rfl⟩ | ⟨i, rfl⟩)
    · obtain ⟨K, hK, hKy⟩ := mem_tower.mp hy
      exact le_iSup F ⟨K, hK⟩ (Submodule.subset_span (.inl ⟨y, hKy, rfl⟩))
    · exact le_iSup F ⟨⊥, .base⟩ (Submodule.subset_span (.inr ⟨i, rfl⟩))
  choose f hf using fun i => (Submodule.mem_iSup_of_directed _ hd).mp (hle (h i))
  obtain ⟨K, hK⟩ := hd.finite_le f
  exact ⟨K, K.property, fun i => hK i (hf i)⟩

/-- No further elements are created by applying another allowed block to the
field of all finite constructions. -/
theorem Step.le_tower {L : Base} (h : Step (tower n) L t) (hm : m < n) : L ≤ tower n := by
  intro x hx
  let z : Option (Fin m) → ℂ := fun i => i.elim x t
  have hz : ∀ i, z i ∈ L
    | none => hx
    | some i => h.mem i
  obtain ⟨K, hK, hs⟩ := finite_forms z (t := t) (n := n) fun i =>
    mem_forms.mpr fun d hd ht => h.kill d hd ht _ (hz i)
  let B := adjoin ℚ ((K : Set ℂ) ∪ Set.range z)
  have hzB (i) : z i ∈ B := subset_adjoin _ _ (.inr ⟨i, rfl⟩)
  have s : Step K B t := by
    refine ⟨fun y hy => subset_adjoin _ _ (.inl hy), fun i => hzB (some i), ?_⟩
    intro d hd ht y hy
    induction hy using adjoin_induction with
    | mem y hy =>
      rcases hy with hy | ⟨i, rfl⟩
      · exact hd y hy
      · exact mem_forms.mp (hs i) d hd ht
    | algebraMap q => exact d.map_algebraMap q
    | add y w _ _ hy hw => rw [map_add, hy, hw, add_zero]
    | mul y w _ _ hy hw => rw [d.leibniz, hy, hw, smul_zero, smul_zero, add_zero]
    | inv y _ hy => rw [d.leibniz_inv, hy, smul_zero]
  exact (hK.step hm s).le_tower (hzB none)

end

/-- The tower is the least field closed under every block below the cutoff. -/
theorem tower_isLeast (n : ℕ) :
    IsLeast {K : Base | ∀ {m : ℕ} {t : Fin m → ℂ} {L : Base}, Step K L t → m < n → L ≤ K}
      (tower n) := by
  refine ⟨fun {_ _ _} s hm => s.le_tower hm, ?_⟩
  intro A hA
  apply iSup_le
  rintro ⟨B, hB⟩
  change B ≤ A
  induction hB with
  | base => exact bot_le
  | @step K L m t _ hm s ih =>
    have h := s.sup_left A
    rw [sup_eq_left.mpr ih] at h
    exact le_sup_right.trans (hA h hm)

end ExpRel
