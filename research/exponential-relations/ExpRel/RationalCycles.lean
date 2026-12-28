import ExpRel.RationalScale
import ExpRel.RationalGap
import ExpRel.RationalOrder
import ExpRel.MixedSigns

/-! # Higher rational exponential cycles do not exist

Garycki, F30, version 2.0, Chapter 6, Open problem 17. The proof works for
every complex slope, independently of any transcendence hypothesis.
-/

namespace ExpRel

theorem no_rational_cycle {n : ℕ} (hn : 3 ≤ n) {b : ℂ} {x : Fin n → ℚ}
    (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) : False := by
  let : NeZero n := ⟨by omega⟩
  have hx (i : Fin n) : x i ≠ 0 := by
    obtain ⟨j, rfl⟩ := (finRotate n).surjective i
    intro hz
    exact Complex.exp_ne_zero _ ((eq j).trans (by rw [hz, Rat.cast_zero]))
  have hm : ∃ i, x i < 0 := by
    by_contra! h
    exact same_sign_impossible hn hi eq (.inl fun i => lt_of_le_of_ne (h i) (hx i).symm)
  have hp : ∃ i, 0 < x i := by
    by_contra! h
    exact same_sign_impossible hn hi eq (.inr fun i => lt_of_le_of_ne (h i) (hx i))
  obtain ⟨d, r, a, hd, hr, ha, he⟩ := rational_scale hx eq
  exact mixed_sign_impossible (fun h h' hu hv e => rational_gap h h' hu hv e)
    hn hi hx hd hr ha he hp hm

theorem irrational_vertex {n : ℕ} (hn : 3 ≤ n) {b : ℂ} {x : Fin n → ℂ}
    (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * x i) = x (finRotate n i)) :
    ∃ i, ∀ q : ℚ, x i ≠ (q : ℂ) := by
  by_contra! h
  choose a ha using h
  refine no_rational_cycle hn (b := b) (x := a) ?_ ?_
  · intro i j e
    exact hi (by rw [ha i, ha j, e])
  · intro i
    rw [← ha, ← ha, eq]

end ExpRel
