import ExpRel.LogBases
import ExpRel.Height
import ExpRel.Mask

/-! # Motion and non-repetition in an exponential tower with prescribed endpoint -/

namespace ExpRel

variable {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ} {Y : ℂ}

/-- If the anchor is stationary, the first two arguments are rational
multiples of the endpoint. Their quotient would be rational as well. -/
theorem height_seed (A : Realization) (s : Step ⊥ K (fun _ : Fin 1 => Y))
    (h : Monomial K t (heightMap m)) (hm : 2 ≤ m)
    (hi : ∀ q : ℚ, Complex.exp (t 0) ≠ (q : ℂ))
    (e : ∀ i, t 0 * Complex.exp (t i) = if finRotate m i = 0 then Y else t (finRotate m i)) :
    Active (velocities K t) 0 := by
  by_contra hn
  have rat (i : Fin m) : ∃ q : ℚ, (q : ℂ) * Y = t i := by
    have hm' : t i ∈ Submodule.span ℚ ({Y} : Set ℂ) := by
      by_contra ho
      exact hn (height_anchor h A (s.rigid bot_rigid) i
        (active_over_log A s h.controlled i ho))
    obtain ⟨q, hq⟩ := Submodule.mem_span_singleton.mp hm'
    exact ⟨q, by simpa only [Rat.smul_def] using hq⟩
  obtain ⟨p, hp⟩ := rat 0
  obtain ⟨q, hq⟩ := rat (finRotate m 0)
  have hp0 : (p : ℂ) ≠ 0 := fun he => h.nz 0 (by rw [← hp, he, zero_mul])
  have hr : finRotate m 0 ≠ 0 := by
    rw [finRotate_apply, zero_add]
    apply Fin.ne_of_val_ne
    rw [Fin.val_one', Nat.mod_eq_of_lt (show 1 < m from hm), Fin.val_zero]
    exact one_ne_zero
  apply hi (q / p)
  apply mul_left_cancel₀ (h.nz 0)
  rw [e, ite_eq_right hr, ← hq, ← hp, Rat.cast_div]
  field_simp

/-- A repetition propagates all the way to the endpoint, but an active
argument cannot equal an element of the fixed base field. -/
theorem injective_of_active (ha : ∀ i, Active (velocities K t) i) (hY : Y ∈ K)
    (e : ∀ i, t 0 * Complex.exp (t i) = if finRotate m i = 0 then Y else t (finRotate m i)) :
    Function.Injective t := by
  have hne (i : Fin m) : t i ≠ Y := by
    intro he
    obtain ⟨v, hv, hi⟩ := ha i
    obtain ⟨D, hD, hd⟩ := mem_velocities.mp hv
    exact hi (by rw [← hd, he, hD _ hY])
  let p := fun i => ∀ j, t i = t j → i = j
  have next (i j : Fin m) (hij : t i = t j) :
      (if finRotate m i = 0 then Y else t (finRotate m i)) =
        (if finRotate m j = 0 then Y else t (finRotate m j)) := by
    rw [← e i, ← e j, hij]
  obtain ⟨k, hk⟩ := (finRotate m).surjective 0
  have last (i : Fin m) (hi : finRotate m i = 0) : p i := by
    intro j hij
    apply (finRotate m).injective
    by_cases hj : finRotate m j = 0
    · rw [hi, hj]
    have hn := next i j hij
    rw [ite_eq_left hi, ite_eq_right hj] at hn
    exact (hne _ hn.symm).elim
  have back (i : Fin m) (h : p (finRotate m i)) : p i := by
    by_cases hi : finRotate m i = 0
    · exact last i hi
    intro j hij
    by_cases hj : finRotate m j = 0
    · exact (last j hj i hij.symm).symm
    apply (finRotate m).injective
    apply h
    simpa only [ite_eq_right hi, ite_eq_right hj] using next i j hij
  exact fun i j hij => cycle_propagate back k (last k hk) i j hij

end ExpRel
