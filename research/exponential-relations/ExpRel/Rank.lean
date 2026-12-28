import ExpRel.Space

/-! # The number of chain rules required to extinguish a full velocity space -/

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

/-- All prescribed velocities over a base imply algebraic independence over that base. -/
theorem ai_of_top {ι : Type} {K : Base} {z : ι → ℂ} (h : velocities K z = ⊤) :
    AlgebraicIndependent K z := by
  apply algebraicIndependent_iff_deriv.mpr
  intro v
  obtain ⟨D, hK, hv⟩ := mem_velocities.mp (show v ∈ velocities K z by rw [h]; trivial)
  let d : Derivation K ℂ ℂ := {
    toFun := D
    map_add' := map_add D
    map_smul' := by
      intro a x
      change D (a.val * x) = a.val * D x
      rw [D.leibniz, hK _ a.property, smul_zero, add_zero, smul_eq_mul]
    map_one_eq_zero' := D.map_one_eq_zero
    leibniz' := D.leibniz }
  exact ⟨d, hv⟩

/-- Lift velocities linearly and record the defects of the lifted derivations.
The resulting map is injective even when the derivation space is infinite-dimensional. -/
private theorem lift_defects {ι : Type} {K L : Base} {m : ℕ} {t : Fin m → ℂ}
    {z : ι → ℂ} (hs : Step K L t) (ht : velocities K z = ⊤)
    (hb : velocities L z = ⊥) :
    ∃ p : (ι → ℂ) →ₗ[ℂ] (Fin m → ℂ), Function.Injective p ∧
      ∀ v, ∃ D : Der, Kills D K ∧ (∀ i, D (z i) = v i) ∧ ∀ i, defect D (t i) = p v i := by
  let ev : Derivation K ℂ ℂ →ₗ[ℂ] (ι → ℂ) :=
    { toFun := fun D i => D (z i)
      map_add' := fun _ _ => rfl
      map_smul' := fun _ _ => rfl }
  have hev : LinearMap.range ev = ⊤ := by
    apply LinearMap.range_eq_top.mpr
    intro v
    obtain ⟨D, hD⟩ := derivation_of_independent (ai_of_top ht) v
    exact ⟨D, funext hD⟩
  obtain ⟨lift, hlift⟩ := ev.exists_rightInverse_of_surjective hev
  let rules : Derivation K ℂ ℂ →ₗ[ℂ] (Fin m → ℂ) :=
    { toFun := fun D i => D (t i) - D (Complex.exp (t i)) / Complex.exp (t i)
      map_add' := by
        intro D E
        funext i
        rw [Pi.add_apply, Derivation.add_apply, Derivation.add_apply, add_div, add_sub_add_comm]
      map_smul' := by
        intro a D
        funext i
        rw [Pi.smul_apply, RingHom.id_apply, Derivation.smul_apply, Derivation.smul_apply,
          smul_sub, smul_eq_mul, smul_eq_mul, smul_eq_mul, mul_div_assoc] }
  have hinj : Function.Injective (rules.comp lift) := by
    apply (injective_iff_map_eq_zero _).mpr
    intro v hv
    let D := (lift v).restrictScalars ℚ
    have hK : Kills D K := fun x hx => (lift v).map_algebraMap ⟨x, hx⟩
    have hL : Kills D L := hs.kill D hK (fun i => congrFun hv i)
    have hm : v ∈ velocities L z :=
      mem_velocities.mpr ⟨D, hL, fun i => congrFun (DFunLike.congr_fun hlift v) i⟩
    simpa only [hb, Submodule.mem_bot] using hm
  refine ⟨_, hinj, fun v => ⟨(lift v).restrictScalars ℚ, ?_, ?_, fun _ => rfl⟩⟩
  · exact fun x hx => (lift v).map_algebraMap ⟨x, hx⟩
  · exact fun i => congrFun (DFunLike.congr_fun hlift v) i

/-- An m-argument block cannot take a full n-dimensional velocity space to zero
unless n ≤ m. -/
theorem width_bound {ι : Type} [Fintype ι] {K L : Base} {m : ℕ} {t : Fin m → ℂ}
    {z : ι → ℂ} (hs : Step K L t) (ht : velocities K z = ⊤)
    (hb : velocities L z = ⊥) : Fintype.card ι ≤ m := by
  obtain ⟨_, hinj, _⟩ := lift_defects hs ht hb
  simpa only [Module.finrank_pi, Fintype.card_fin] using
    LinearMap.finrank_le_finrank_of_injective hinj

/-- In the case of equality, every derivation over K fixing z satisfies all
the chain rules of the block. No membership of the z-coordinates in L is assumed. -/
theorem defect_zero_of_sharp_width {ι : Type} [Fintype ι] {K L : Base} {m : ℕ}
    {t : Fin m → ℂ} {z : ι → ℂ} (hs : Step K L t) (ht : velocities K z = ⊤)
    (hb : velocities L z = ⊥) (hm : Fintype.card ι = m) :
    ∀ D : Der, Kills D K → (∀ i, D (z i) = 0) → ∀ i, defect D (t i) = 0 := by
  intro D hD hz
  obtain ⟨p, hinj, hp⟩ := lift_defects hs ht hb
  have hsurj : Function.Surjective p :=
    (LinearMap.injective_iff_surjective_of_finrank_eq_finrank
      (by rw [Module.finrank_pi, Module.finrank_pi, Fintype.card_fin, hm])).mp hinj
  obtain ⟨v, hv⟩ := hsurj (fun i => defect D (t i))
  obtain ⟨E, he, hev, hep⟩ := hp v
  have hk : Kills (E - D) K := fun x hx => by
    rw [Derivation.sub_apply, he x hx, hD x hx, sub_zero]
  have hL : Kills (E - D) L := by
    apply hs.kill _ hk
    intro i
    have heq : defect E (t i) = defect D (t i) := (hep i).trans (congrFun hv i)
    rw [defect, Derivation.sub_apply, Derivation.sub_apply, sub_div, sub_sub_sub_comm]
    exact sub_eq_zero.mpr heq
  have hvL : v ∈ velocities L z := mem_velocities.mpr ⟨E - D, hL, fun i => by
    rw [Derivation.sub_apply, hev, hz, sub_zero]⟩
  have hv0 : v = 0 := by simpa only [hb, Submodule.mem_bot] using hvL
  rw [hv0, map_zero] at hv
  exact fun i => congrFun hv.symm i

open IntermediateField in
/-- A block of the minimum width generates precisely the same relative
algebraic closure as adjoining the tuple z. -/
theorem sharp_width {ι : Type} [Fintype ι] {K L : Base} {m : ℕ} {t : Fin m → ℂ}
    {z : ι → ℂ} (hs : Step K L t) (ht : velocities K z = ⊤)
    (hb : velocities L z = ⊥) (hm : Fintype.card ι = m) :
    L.acl = (K.adjoinSet (Set.range z)).acl := by
  apply le_antisymm
  · apply acl_le_acl.mpr
    intro x hx
    apply mem_acl.mpr
    refine isAlgebraic_iff_deriv_zero.mpr fun D => ?_
    let d := D.restrictScalars ℚ
    have hk : Kills d K := fun a ha => D.map_algebraMap ⟨a, le_adjoinSet _ _ ha⟩
    have hz : ∀ i, d (z i) = 0 := fun i =>
      D.map_algebraMap ⟨z i, subset_adjoinSet _ _ ⟨i, rfl⟩⟩
    exact hs.kill d hk (defect_zero_of_sharp_width hs ht hb hm d hk hz) x hx
  · refine acl_le_acl.mpr (adjoinSet_le_iff.mpr ⟨hs.le.trans L.le_acl, ?_⟩)
    rintro _ ⟨i, rfl⟩
    apply mem_acl.mpr
    refine isAlgebraic_iff_deriv_zero.mpr fun D => ?_
    have hv : (fun j => D (z j)) ∈ velocities L z :=
      mem_velocities.mpr ⟨D.restrictScalars ℚ, fun x hx => D.map_algebraMap ⟨x, hx⟩,
        fun _ => rfl⟩
    have hv0 : (fun j => D (z j)) = 0 := by simpa only [hb, Submodule.mem_bot] using hv
    exact congrFun hv0 i

end ExpRel
