import ExpRel.Matching

/-! # Comparing two height blocks

The indicator of the anchor class gives the same nonzero entry at every
active row. Comparing rows first identifies the anchor class, then the
actual values of linked coordinates, and finally their successors.
-/

namespace ExpRel

variable {n m : ℕ} [NeZero n] [NeZero m] {K L : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}

private theorem anchor_evaluation (g : Monomial K t (heightMap m))
    (A : Realization) (hK : Rigid K) {j : Fin m} (hj : Active (velocities K t) j)
    (D : Der) (one : D (t 0) / t 0 = 1)
    (zero : ∀ k, ¬ Linked (t 0) (t k) → D (t k) / t k = 0) :
    (heightMap m).B (fun k => D (t k) / t k) j = -1 := by
  rw [heightMap_apply, one]
  by_cases hnext : finRotate m j = 0
  · rw [ite_eq_left hnext, zero_sub]
  have unlinked : ¬ Linked (t 0) (t (finRotate m j)) := by
    intro e
    obtain ⟨v, hv, vj⟩ := hj
    obtain ⟨u, hu, rfl⟩ := g.backward A hK v hv
    obtain ⟨E, _, hE⟩ := mem_velocities.mp hu
    have eq := e E
    rw [hE, hE] at eq
    exact vj (by rw [heightMap_apply, ite_eq_right hnext, eq, sub_self])
  rw [ite_eq_right hnext, zero _ unlinked, zero_sub]

/-- The last target row detects only its anchor. Its matching row in the
supplying block is active, so it must detect the same anchor class. -/
theorem height_match_anchor (h : Monomial K z (heightMap n))
    (g : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (hs : Step K L t) (ht : velocities K z = ⊤) (hb : velocities L z = ⊥) :
    Linked (z 0) (t 0) := by
  obtain ⟨i, hi⟩ := (finRotate n).surjective 0
  obtain ⟨j, e⟩ := h.matching g A hK hs ht hb i
  have hj := e.active (top_active ht i) (h.nz i)
  have ha := height_anchor g A hK j hj
  obtain ⟨D, hd, hone, hzero⟩ := (g.pair h).indicator A hK (.inl 0) (active_left z ha)
  have et := anchor_evaluation g A hK hj D (hone (.inl 0) (.refl _))
    (fun k => hzero (.inl k))
  by_contra hn
  have ez : D (z 0) / z 0 = 0 := hzero (.inr 0) (fun he => hn (Linked.symm he))
  have er := h.row g A hK e D hd
  rw [et, heightMap_apply, ite_eq_left hi, ez, sub_self, zero_div] at er
  exact div_ne_zero (neg_ne_zero.mpr one_ne_zero) (g.nz j) er.symm

/-- A matched target row determines the supplying value and, except at
the last target row, determines the class of the supplying successor.
A further successor after the last target row must be inactive. -/
theorem height_match_row (h : Monomial K z (heightMap n))
    (g : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ht : velocities K z = ⊤) (ha : Linked (z 0) (t 0)) {i : Fin n} {j : Fin m}
    (e : Linked (z i) (t j)) :
    z i = t j ∧
      (finRotate n i ≠ 0 → finRotate m j ≠ 0 ∧ Linked (z (finRotate n i)) (t (finRotate m j))) ∧
      (finRotate n i = 0 → finRotate m j ≠ 0 → ¬ Active (velocities K t) (finRotate m j)) := by
  have eq : z i = t j := by
    obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl 0)
      (active_left t (top_active ht 0))
    have ez := anchor_evaluation h A hK (top_active ht i) D (hone (.inl 0) (.refl _))
      (fun k => hzero (.inl k))
    have hj := e.active (top_active ht i) (h.nz i)
    have et := anchor_evaluation g A hK hj D (hone (.inr 0) ha)
      (fun k hk => hzero (.inr k) (fun he => hk (ha.symm.trans he)))
    have er := (div_eq_div_iff (h.nz i) (g.nz j)).mp (h.row g A hK e D hd)
    rw [ez, et, neg_one_mul, neg_one_mul, neg_inj] at er
    exact er.symm
  have next_eq (D : Der) (hd : Kills D K) :
      (if finRotate n i = 0 then 0 else D (z (finRotate n i)) / z (finRotate n i)) =
      (if finRotate m j = 0 then 0 else D (t (finRotate m j)) / t (finRotate m j)) := by
    have er := h.row g A hK e D hd
    rw [heightMap_apply, heightMap_apply, eq, ha D, div_left_inj' (g.nz j), sub_left_inj] at er
    exact er
  refine ⟨eq, ?_, ?_⟩
  · intro hi
    obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl (finRotate n i))
      (active_left t (top_active ht _))
    have ez : D (z (finRotate n i)) / z (finRotate n i) = 1 := hone (.inl _) (.refl _)
    have en := next_eq D hd
    rw [ite_eq_right hi, ez] at en
    have hj : finRotate m j ≠ 0 := fun hj => one_ne_zero (by simpa only [ite_eq_left hj] using en)
    refine ⟨hj, ?_⟩
    by_contra hn
    have et : D (t (finRotate m j)) / t (finRotate m j) = 0 := hzero (.inr _) hn
    rw [ite_eq_right hj, et] at en
    exact one_ne_zero en
  · rintro hi hj ⟨v, hv, hn⟩
    obtain ⟨D, hd, hD⟩ := mem_velocities.mp hv
    have en := next_eq D hd
    rw [ite_eq_left hi, ite_eq_right hj, hD] at en
    exact div_ne_zero hn (g.nz _) en.symm

/-- An inactive supplying row has a nonterminal successor in the target
anchor class. -/
theorem height_match_inactive (h : Monomial K z (heightMap n))
    (g : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ht : velocities K z = ⊤) (ha : Linked (z 0) (t 0)) {j : Fin m}
    (hj : ¬ Active (velocities K t) j) :
    finRotate m j ≠ 0 ∧ Linked (z 0) (t (finRotate m j)) := by
  obtain ⟨D, hd, hone, hzero⟩ := g.indicator A hK 0 (ha.active (top_active ht 0) (h.nz 0))
  have hv := log_velocity A hK g.controlled D hd
  rw [g.law D hd] at hv
  have er : (heightMap m).B (fun k => D (t k) / t k) j = 0 :=
    Classical.byContradiction fun hn => hj ⟨_, hv, hn⟩
  rw [heightMap_apply, hone 0 (.refl _), sub_eq_zero] at er
  have hn : finRotate m j ≠ 0 := fun he => zero_ne_one (by simpa only [ite_eq_left he] using er)
  refine ⟨hn, ha.trans ?_⟩
  by_contra hbad
  rw [ite_eq_right hn, hzero _ hbad] at er
  exact zero_ne_one er

end ExpRel
