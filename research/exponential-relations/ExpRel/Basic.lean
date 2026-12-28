import Mathlib
import OAI.NumberTheory.Transcendence.Shared.FieldDerivation
import OAI.NumberTheory.Transcendence.Fields.Core

/-! # Differential inputs and fields obtained by successive exponential adjunctions. -/

noncomputable section

namespace ExpRel

abbrev Base := IntermediateField ℚ ℂ
abbrev Der := Derivation ℚ ℂ ℂ

/-- The defect from the analytic chain rule for an abstract field derivation. -/
def defect (D : Der) (x : ℂ) : ℂ := D x - D (Complex.exp x) / Complex.exp x

/-- The exact input from the exponential discrepancy theorem. -/
def Realization : Prop := ∀ f : ℂ →+ ℂ, ∃ D : Der, ∀ x : ℂ, defect D x = f x

def Kills (D : Der) (K : Base) : Prop := ∀ x ∈ K, D x = 0

/-- On this field the exponential chain rule forces a derivation to vanish. -/
def Rigid (K : Base) : Prop := ∀ D : Der, (∀ x ∈ K, defect D x = 0) → Kills D K

/-- A block with m exponential arguments. The value field may include every
element that is fixed once the m chain rules hold over the old field. -/
structure Step (K L : Base) {m : ℕ} (t : Fin m → ℂ) : Prop where
  le : K ≤ L
  mem : ∀ i, t i ∈ L
  kill : ∀ D : Der, Kills D K → (∀ i, defect D (t i) = 0) → Kills D L

/-- Fields obtainable in finitely many successive blocks, each of width < n. -/
inductive Built (n : ℕ) : Base → Prop
  | base : Built n ⊥
  | step {K L : Base} {m : ℕ} {t : Fin m → ℂ} :
      Built n K → m < n → Step K L t → Built n L

/-- Allow all finite towers at once. -/
def tower (n : ℕ) : Base := ⨆ K : {K : Base // Built n K}, K.val

end ExpRel
