import ExpRel.Height

/-! # Resetting a height block with a coefficient from the base

A fixed multiplicative coefficient disappears on taking a logarithmic
differential. The five equations below make this distinction explicit:
the exponent map sees five rows, but the field uses just two generators.
-/

namespace ExpRel

open IntermediateField

theorem weighted_height_law {m : ℕ} [NeZero m] {K : Base} {t c : Fin m → ℂ} {b : ℂ}
    (hb : b ∈ K) (ht : ∀ i, t i ≠ 0) (hc : ∀ i, c i ≠ 0) (hcK : ∀ i, c i ∈ K)
    (he : ∀ i, t 0 * Complex.exp (t i) =
      c i * (if finRotate m i = 0 then b else t (finRotate m i))) :
    Monomial K t (heightMap m) where
  nz := ht
  law D hd := by
    funext i
    have h : D (Complex.exp (t i)) / Complex.exp (t i) =
        D (t 0 * Complex.exp (t i)) / (t 0 * Complex.exp (t i)) - D (t 0) / t 0 := by
      rw [D.leibniz, smul_eq_mul, smul_eq_mul]
      field_simp [ht 0, Complex.exp_ne_zero]
      ring
    rw [heightMap_apply, h, he i, D.leibniz, hd _ (hcK i), smul_zero, add_zero,
      smul_eq_mul, mul_div_mul_left _ _ (hc i)]
    split
    · rw [hd b hb, zero_div]
    · rfl

/-- The middle coefficient sends the third row back to the initial value. -/
theorem reset_equations {u v Y : ℂ} (huv : u * Complex.exp u = v)
    (hvY : u * Complex.exp v = Y) :
    let t := ![u, v, Y, u, v]
    let c := ![1, 1, Complex.exp Y, 1, 1]
    ∀ i, u * Complex.exp (t i) = c i * (if finRotate 5 i = 0 then Y else t (finRotate 5 i)) := by
  intro t c i
  fin_cases i <;> norm_num [t, c, finRotate_apply, huv, hvY, mul_comm (Complex.exp Y)]

/-- The reset does not enlarge the value field even though it adds three rows. -/
theorem reset_block {K : Base} {u v Y : ℂ} (hY : Y ∈ K) (heY : Complex.exp Y ∈ K)
    (hu : u ≠ 0) (hv : v ≠ 0) (hY0 : Y ≠ 0) (huv : u * Complex.exp u = v)
    (hvY : u * Complex.exp v = Y) :
    Monomial K ![u, v, Y, u, v] (heightMap 5) ∧
      K.adjoinSet (Set.range ![u, v, Y, u, v]) = K.adjoinSet (Set.range ![u, v]) := by
  constructor
  · refine weighted_height_law (c := ![1, 1, Complex.exp Y, 1, 1]) hY ?_ ?_ ?_
      (reset_equations huv hvY)
    · intro i
      fin_cases i <;> simp [hu, hv, hY0]
    · intro i
      fin_cases i <;> simp [Complex.exp_ne_zero]
    · intro i
      fin_cases i <;> simp [heY]
  · apply le_antisymm
    · refine adjoinSet_le_iff.mpr ⟨le_adjoinSet .., ?_⟩
      rintro _ ⟨i, rfl⟩
      have h₀ := subset_adjoinSet K (Set.range ![u, v]) (Set.mem_range_self 0)
      have h₁ := subset_adjoinSet K (Set.range ![u, v]) (Set.mem_range_self 1)
      fin_cases i
      · exact h₀
      · exact h₁
      · exact le_adjoinSet K _ hY
      · exact h₀
      · exact h₁
    · refine adjoinSet_le_iff.mpr ⟨le_adjoinSet .., ?_⟩
      rintro _ ⟨i, rfl⟩
      fin_cases i
      · exact subset_adjoinSet K (Set.range ![u, v, Y, u, v]) (Set.mem_range_self 0)
      · exact subset_adjoinSet K (Set.range ![u, v, Y, u, v]) (Set.mem_range_self 1)

end ExpRel
