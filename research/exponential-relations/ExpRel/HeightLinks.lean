import ExpRel.HeightMatch

/-! # A single link between two full height blocks

If the anchors were unlinked, the indicator of the first anchor would
force two consecutive coordinates of the second block into that class.
Its full space of velocities separates those coordinates.
-/

namespace ExpRel

variable {n m : ℕ} [NeZero n] [NeZero m] {K : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}

/-- Linking any two rows of full height blocks also links their anchors. -/
theorem height_link_anchor (h : Monomial K z (heightMap n))
    (g : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ht : velocities K z = ⊤) (hu : velocities K t = ⊤)
    {i : Fin n} {j : Fin m} (e : Linked (z i) (t j)) : Linked (z 0) (t 0) := by
  by_contra hn
  obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl 0)
    (active_left t (top_active ht 0))
  have ez : D (z 0) / z 0 = 1 := hone (.inl 0) (.refl _)
  have et : D (t 0) / t 0 = 0 := hzero (.inr 0) hn
  have advance {a : Fin n} {b : Fin m} (link : Linked (z a) (t b)) :
      finRotate m b ≠ 0 ∧ Linked (z 0) (t (finRotate m b)) := by
    have ha : (heightMap n).B (fun k => D (z k) / z k) a = -1 := by
      rw [heightMap_apply, ez]
      by_cases he : finRotate n a = 0
      · rw [ite_eq_left he, zero_sub]
      have hz : D (z (finRotate n a)) / z (finRotate n a) = 0 :=
        hzero (.inl _) (fun eq => he (top_unlinked ht h.nz eq).symm)
      rw [ite_eq_right he, hz, zero_sub]
    have hb := h.row g A hK link D hd
    rw [ha, heightMap_apply, et, sub_zero] at hb
    have hne := div_ne_zero (neg_ne_zero.mpr (one_ne_zero : (1 : ℂ) ≠ 0)) (h.nz a)
    have hnext : finRotate m b ≠ 0 := by
      intro he
      rw [ite_eq_left he, zero_div] at hb
      exact hne hb
    refine ⟨hnext, ?_⟩
    by_contra hfail
    have hz : D (t (finRotate m b)) / t (finRotate m b) = 0 := hzero (.inr _) hfail
    rw [ite_eq_right hnext, hz, zero_div] at hb
    exact hne hb
  obtain ⟨hj, hfirst⟩ := advance e
  have hsecond := (advance hfirst).2
  have he := top_unlinked hu g.nz (hfirst.symm.trans hsecond)
  have hlt := (finRotate_symm_lt_iff_ne_zero (finRotate m j)).mpr hj
  rw [Equiv.symm_apply_apply] at hlt
  exact hlt.ne ((finRotate m).injective he)

/-- Linked entries of two full height blocks coincide as complex numbers. -/
theorem height_link_eq (h : Monomial K z (heightMap n))
    (g : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (ht : velocities K z = ⊤) (hu : velocities K t = ⊤)
    {i : Fin n} {j : Fin m} (e : Linked (z i) (t j)) : z i = t j :=
  (height_match_row h g A hK ht (height_link_anchor h g A hK ht hu e) e).1

end ExpRel
