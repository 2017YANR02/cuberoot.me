import Mathlib

/-! # Primitive integer labels for an all-real cycle

Reality of each image constrains the imaginary part of its argument.
Dividing the resulting integer labels by a generator of their ideal
leaves a positive real step and labels generating the unit ideal.
-/

namespace ExpRel

open Submodule.IsPrincipal

/-- Orient a generator so that the corresponding real step is positive. -/
private theorem oriented_generator {n : ℕ} [NeZero n] {r : ℝ} {m : Fin n → ℤ}
    (h : r * (m 0 : ℝ) ≠ 0) :
    ∃ g : ℤ, g ∈ Submodule.span ℤ (Set.range m) ∧ 0 < r * (g : ℝ) ∧ ∀ i, g ∣ m i := by
  let I : Ideal ℤ := Ideal.span (Set.range m)
  have hd (i) : generator I ∣ m i :=
    (mem_iff_generator_dvd I).mp (Ideal.subset_span (Set.mem_range_self i))
  have hn : r * ((generator I : ℤ) : ℝ) ≠ 0 := by
    obtain ⟨a, ha⟩ := hd 0
    intro hz
    apply h
    rw [ha, Int.cast_mul, ← mul_assoc, hz, zero_mul]
  rcases lt_or_gt_of_ne hn with hneg | hpos
  · exact ⟨-generator I, I.neg_mem (generator_mem I),
      by rw [Int.cast_neg, mul_neg]; exact neg_pos.mpr hneg, fun i => neg_dvd.mpr (hd i)⟩
  · exact ⟨generator I, generator_mem I, hpos, hd⟩

/-- Every all-real cycle with nonreal exponent coefficient lies in a real
lattice. The chosen lattice is exactly the integer span of the cycle. -/
theorem real_labels {n : ℕ} [NeZero n] {b : ℂ} {x : Fin n → ℝ} (hb : b.im ≠ 0)
    (hx : ∀ i, x i ≠ 0)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) :
    ∃ (d : ℝ) (a : Fin n → ℤ), 0 < d ∧ (∀ i, x i = d * (a i : ℝ)) ∧
      (1 : ℤ) ∈ Submodule.span ℤ (Set.range a) := by
  let r := Real.pi / b.im
  have h (i) : ∃ m : ℤ, x i = r * (m : ℝ) := by
    have he := congrArg Complex.im (eq i)
    rw [Complex.exp_im, Complex.ofReal_im] at he
    have hs := (mul_eq_zero.mp he).resolve_left (Real.exp_ne_zero _)
    rw [Complex.mul_im, Complex.ofReal_im, Complex.ofReal_re, mul_zero, zero_add] at hs
    obtain ⟨m, hm⟩ := Real.sin_eq_zero_iff.mp hs
    refine ⟨m, ?_⟩
    dsimp only [r]
    rw [div_mul_eq_mul_div, eq_div_iff hb, mul_comm (x i), ← hm, mul_comm]
  choose m hm using h
  obtain ⟨g, hg, hpos, hd⟩ := oriented_generator (m := m) (r := r) (by rw [← hm]; exact hx 0)
  choose a ha using hd
  refine ⟨r * (g : ℝ), a, hpos, fun i => ?_, ?_⟩
  · rw [hm, ha, Int.cast_mul, mul_assoc]
  · let L := LinearMap.mul ℤ ℤ g
    have hl : L ∘ a = m := funext fun i => (ha i).symm
    have hg' : g ∈ (Submodule.span ℤ (Set.range a)).map L := by
      rw [Submodule.map_span, ← Set.range_comp, hl]
      exact hg
    obtain ⟨u, hu, he⟩ := hg'
    have hn : g ≠ 0 := by
      intro hz
      rw [hz, Int.cast_zero, mul_zero] at hpos
      exact lt_irrefl _ hpos
    have hu' : u = 1 := mul_left_cancel₀ hn (he.trans (mul_one g).symm)
    rwa [hu'] at hu

end ExpRel
