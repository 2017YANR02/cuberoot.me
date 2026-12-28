import ExpRel.Matching

/-! # Simultaneous quotients of independent arguments

For a super-root x, its first two logarithmic coordinates satisfy u x = v.
We can pass from any family of disjoint coordinate pairs to the roots
themselves, while retaining any further independent coordinates.
-/

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

variable {ι κ : Type} {K : Base} {x u v : ι → ℂ} {y : κ → ℂ}

/-- Prescribe the increments of the ratios and the extra coordinates by
fixing every denominator and varying its numerator independently. -/
theorem ai_quotients (h : AlgebraicIndependent K (Sum.elim (Sum.elim u v) y))
    (hu : ∀ i, u i ≠ 0) (he : ∀ i, u i * x i = v i) :
    AlgebraicIndependent K (Sum.elim x y) := by
  apply ai_of_top
  refine eq_top_iff.mpr fun w _ => ?_
  let p : (ι ⊕ ι) ⊕ κ → ℂ := Sum.elim
    (Sum.elim (fun _ => 0) (fun i => u i * w (.inl i))) (fun j => w (.inr j))
  obtain ⟨D, hd⟩ := derivation_of_independent h p
  refine mem_velocities.mpr ⟨D.restrictScalars ℚ,
    fun a ha => D.map_algebraMap ⟨a, ha⟩, ?_⟩
  rintro (i | j)
  · have h0 : D (u i) = 0 := hd (.inl (.inl i))
    have h1 : D (v i) = u i * w (.inl i) := hd (.inl (.inr i))
    rw [← he i, D.leibniz, h0, smul_zero, add_zero, smul_eq_mul] at h1
    exact mul_left_cancel₀ (hu i) h1
  · exact hd (.inr j)

/-- Select pairwise disjoint numerator and denominator slots and any
untouched slots in a larger independent tuple. -/
theorem ai_quotients_of_injective {δ : Type} {z : δ → ℂ} (hz : AlgebraicIndependent K z)
    (a b : ι → δ) (c : κ → δ) (hi : Function.Injective (Sum.elim (Sum.elim a b) c))
    (he : ∀ i, z (a i) * x i = z (b i)) :
    AlgebraicIndependent K (Sum.elim x (z ∘ c)) := by
  apply ai_quotients (u := z ∘ a) (v := z ∘ b) _ (fun i => hz.ne_zero (a i)) he
  have h := hz.comp _ hi
  have e : z ∘ Sum.elim (Sum.elim a b) c =
      Sum.elim (Sum.elim (z ∘ a) (z ∘ b)) (z ∘ c) := by
    funext i
    rcases i with (i | i) | i <;> rfl
  rwa [e] at h

private theorem slots_injective {β : ι → Type} (a b : ∀ i, β i)
    (hab : ∀ i, a i ≠ b i) :
    Function.Injective (Sum.elim (Sum.elim
      (fun i => Sum.inl (⟨i, a i⟩ : Σ j, β j)) (fun i => Sum.inl ⟨i, b i⟩))
      (Sum.inr : κ → (Σ j, β j) ⊕ κ)) := by
  rintro ((i | i) | i) ((j | j) | j) hij <;>
    simp only [Sum.elim_inl, Sum.elim_inr, Sum.inl.injEq, Sum.inr.injEq,
      reduceCtorEq, Sigma.mk.injEq] at hij ⊢
  · exact hij.1
  · obtain ⟨rfl, hne⟩ := hij
    exact hab i (eq_of_heq hne)
  · obtain ⟨rfl, hne⟩ := hij
    exact hab i (eq_of_heq hne).symm
  · exact hij.1
  · exact hij

/-- In a family of blocks with possibly different sizes, two different
slots in each block suffice. Retain every entry of the auxiliary tuple. -/
theorem ai_quotients_sigma {β : ι → Type} {z : (Σ i, β i) → ℂ}
    (h : AlgebraicIndependent K (Sum.elim z y)) (a b : ∀ i, β i)
    (hab : ∀ i, a i ≠ b i) (he : ∀ i, z ⟨i, a i⟩ * x i = z ⟨i, b i⟩) :
    AlgebraicIndependent K (Sum.elim x y) := by
  have hm := ai_quotients_of_injective (x := x) h
    (fun i => Sum.inl ⟨i, a i⟩) (fun i => Sum.inl ⟨i, b i⟩)
    (Sum.inr : κ → (Σ j, β j) ⊕ κ) (slots_injective a b hab) he
  simpa only [show Sum.elim z y ∘ Sum.inr = y from rfl] using hm

end ExpRel
