import ExpRel.Nonunit

/-! # Exact simultaneous width at a prescribed height

The arguments of the tower move together or are all fixed. A step with
fewer arguments cannot cause the transition, even after adjoining the
endpoint as a logarithm in advance.
-/

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

variable {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ} {Y : ℂ}

/-- The velocity space cannot have an intermediate dimension. -/
theorem height_dichotomy (h : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (hne : ∀ i, Complex.exp (t i) ≠ 1)
    (he : ∀ i, finRotate m i ≠ 0 → t 0 * Complex.exp (t i) = t (finRotate m i))
    (hi : Function.Injective t) : velocities K t = ⊥ ∨ velocities K t = ⊤ := by
  by_cases ha : Active (velocities K t) 0
  · exact .inr (height_full h A hK ha hne he hi)
  left
  apply eq_bot_iff.mpr
  intro v hv
  rw [Submodule.mem_bot]
  funext i
  by_contra hv'
  exact ha (height_anchor h A hK i ⟨v, hv, hv'⟩)

/-- Replay arbitrary finite constructions over K. At each stage a collapse
of the velocity space would require at least m arguments. -/
theorem height_over_tower (h : Monomial K t (heightMap m)) (A : Realization) (hK : Built m K)
    (hne : ∀ i, Complex.exp (t i) ≠ 1)
    (he : ∀ i, finRotate m i ≠ 0 → t 0 * Complex.exp (t i) = t (finRotate m i))
    (hi : Function.Injective t) (htop : velocities K t = ⊤) :
    AlgebraicIndependent (tower m) t := by
  apply ai_tower
  intro F hF
  suffices velocities (K ⊔ F) t = ⊤ from (ai_of_top this).mono_base le_sup_right
  induction hF with
  | base => simpa using htop
  | step hF hk s ih =>
    have hL := (s.sup_left K).rigid (hK.sup hF).rigid
    refine (height_dichotomy (h.mono le_sup_left) A hL hne he hi).resolve_left ?_
    intro hb
    exact (not_le.mpr hk) (by
      simpa only [Fintype.card_fin] using width_bound (s.sup_left K) ih hb)

/-- An irrational base giving a nonrepeated endpoint requires the
full height block. Both the arguments and the base are obtained at that width. -/
theorem height_width (A : Realization) (hm : 2 ≤ m)
    (hy : IsAlgebraic ℚ (Complex.exp Y)) (hY : Complex.exp Y ≠ 1 ∨ ∀ i, t i ≠ Y)
    (ht : ∀ i, t i ≠ 0) (hi : ∀ q : ℚ, Complex.exp (t 0) ≠ (q : ℂ))
    (e : ∀ i, t 0 * Complex.exp (t i) = if finRotate m i = 0 then Y else t (finRotate m i)) :
    AlgebraicIndependent (tower m) t ∧ (∀ i, t i ∈ tower (m+1)) ∧
      Transcendental (tower m) (Complex.exp (t 0)) ∧ Complex.exp (t 0) ∈ tower (m+1) := by
  let u := fun _ : Fin 1 => Y
  let K := ((⊥ : Base).adjoinSet (Set.range u)).acl
  have s : Step ⊥ K u := Step.of_controlled A bot_rigid
    (fun D _ _ _ => deriv_zero_of_isAlgebraic D hy)
  have hK : Built m K := Built.base.step hm s
  have hYK : Y ∈ K := s.mem 0
  have h := height_law hYK ht e
  have he (i : Fin m) (hr : finRotate m i ≠ 0) : t 0 * Complex.exp (t i) = t (finRotate m i) :=
    (e i).trans (ite_eq_right hr)
  have ha := height_seed A s h hm hi e
  have hn := nonunit_no_return h A hK.rigid ha hYK hY e
  have hinj := injective_of_active (height_active h A hK.rigid ha hn he) hYK e
  have hai := height_over_tower h A hK hn he hinj (height_full h A hK.rigid ha hn he hinj)
  have hmem (i : Fin m) : t i ∈ tower (m+1) := by
    have block := Step.of_controlled A hK.rigid h.controlled
    exact ((hK.mono (Nat.le_succ m)).step (Nat.lt_succ_self m) block).le_tower (block.mem i)
  have hr : finRotate m 0 ≠ 0 := by
    rw [finRotate_apply, zero_add]
    apply Fin.ne_of_val_ne
    rw [Fin.val_one', Nat.mod_eq_of_lt (show 1 < m from hm), Fin.val_zero]
    exact one_ne_zero
  refine ⟨hai, hmem, ?_, ?_⟩
  · -- Holding the anchor fixed while moving its successor forces the base to move.
    intro halg
    obtain ⟨D, hd⟩ := derivation_of_independent hai (fun i => if i = 0 then 0 else 1)
    have hd0 : D (t 0) = 0 := (hd 0).trans (ite_eq_left rfl)
    have hd1 : D (t (finRotate m 0)) = 1 := (hd _).trans (ite_eq_right hr)
    have hder := congrArg D (he 0 hr)
    rw [D.leibniz, deriv_zero_of_isAlgebraic D halg, hd0, smul_zero, smul_zero,
      add_zero, hd1] at hder
    exact zero_ne_one hder
  · have hx := (tower (m+1)).div_mem (hmem (finRotate m 0)) (hmem 0)
    rwa [← he 0 hr, mul_div_cancel_left₀ _ (ht 0)] at hx

end ExpRel
