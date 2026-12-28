import ExpRel.Counterexample
import ExpRel.RealHeights
import ExpRel.Entry
import ExpRel.Curves
import ExpRel.Exception
import ExpRel.Residue
import ExpRel.AlgebraicCycles
import ExpRel.Simultaneous
import ExpRel.Decomposition
import ExpRel.Germs
import ExpRel.Quotients

/-! # Exponential cycles and super-roots over towers of smaller systems

All dependencies on OpenAI’s exponential discrepancy theorem are (arithmetic : Realization) explicit
arguments of type Realization. The declaration used for that input is
OAI.NumberTheory.Transcendence.Schanuel.exists_derivation_discrepancy_eq.
No reconstruction of its proof is required. The elementary classifications
ExpRel.no_rational_cycle and ExpRel.classify_real_cycle use Mathlib alone.
-/

namespace ExpRel.Results
open IntermediateField ExponentMap

theorem residue : ResidueTest :=
  fun {_ _ _} hy hs => ExpRel.slope_transcendental hy hs

/-- Every point of a cycle of exact period n requires n simultaneous arguments. -/
theorem period_width (arithmetic : Realization) {n : ℕ} {x : Fin n → ℂ} (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (x i) = x (finRotate n i)) :
    AlgebraicIndependent (tower n) x ∧ ∀ i, x i ∈ tower (n + 1) :=
  ExpRel.period_width arithmetic hi eq

theorem strict_width (arithmetic : Realization) (n : ℕ) [NeZero n] : tower n < tower (n+1) :=
  ExpRel.strict_width arithmetic n

/-- Joint statement over arbitrary finite collections of long cycles. -/
theorem exponential_permutation (arithmetic : Realization) {ι : Type} [Finite ι] {n : ℕ}
    {z : ι → ℂ} {σ : Equiv.Perm ι}
    (eq : ∀ i, Complex.exp (z i) = z (σ i))
    (hi : Function.Injective z) (ho : LongOrbits σ n) : AlgebraicIndependent (tower n) z :=
  ExpRel.exponential_permutation arithmetic eq hi ho

theorem algebraic_multipliers (arithmetic : Realization) {ι : Type} [Finite ι] {n : ℕ}
    {z a : ι → ℂ} {σ : Equiv.Perm ι}
    (ha : ∀ i, IsAlgebraic ℚ (a i))
    (eq : ∀ i, z (σ i) = a i * Complex.exp (z i)) (hn : ∀ i, z i ≠ 0)
    (hi : Function.Injective z) (ho : LongOrbits σ n) : AlgebraicIndependent (tower n) z :=
  ExpRel.algebraic_multipliers arithmetic ha eq hn hi ho

/-- The logarithm is arbitrary. A rational two-cycle shows why an exception is needed. -/
theorem log_base_width (arithmetic : Realization) {n : ℕ} (hw : 2 ≤ n) {b : ℂ}
    (hb : b ≠ 0) (he : IsAlgebraic ℚ (Complex.exp b)) {x : Fin n → ℂ}
    (hi : Function.Injective x) (eq : ∀ i, Complex.exp (b * x i) = x (finRotate n i))
    (hir : ∃ i, ∀ q : ℚ, x i ≠ (q : ℂ)) :
    AlgebraicIndependent (tower n) x ∧ ∀ i, x i ∈ tower (n + 1) :=
  ExpRel.log_base_width arithmetic hw hb he hi eq hir

/-- Arbitrary algebraic correspondences, with no uniform degree or branch restriction. -/
theorem mixed_curves (arithmetic : Realization) {ι : Type} [Finite ι] {z : ι → ℂ} {σ : Equiv.Perm ι} {n : ℕ}
    (hn : ∀ i, z i ≠ 0)
    (hp : ∀ i j, i ≠ j → z i ∉ Submodule.span ℚ ({z j} : Set ℂ))
    (hy : ∀ i, Transcendental ℚ (Complex.exp (z i)))
    (hc : ∀ i, IsAlgebraic (IntermediateField.adjoin ℚ ({z (σ i)} : Set ℂ))
      (Complex.exp (z i))) (ho : LongOrbits σ n) :
    AlgebraicIndependent (tower n) z :=
  ExpRel.mixed_curves arithmetic residue hn hp hy hc ho

/-- Dimension, exact argument space and exclusivity at the first dependence. -/
theorem first_entry (arithmetic : Realization) {n m : ℕ} {K L : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}
    (hK : Rigid K) (hs : Step K L t)
    (hn : 2 ≤ n) (h : Monomial K z (shift (finRotate n))) (hi : Function.Injective z)
    (hnew : ¬ ∀ i, z i ∈ K) (hd : ¬ AlgebraicIndependent L z) :
    AlgebraicIndependent K z ∧ n ≤ m ∧ (∀ i, z i ∈ K.adjoinSet (Set.range t)) ∧
    (n = m → Submodule.span ℚ ((K : Set ℂ) ∪ Set.range t) =
      Submodule.span ℚ ((K : Set ℂ) ∪ Set.range z) ∧
      K.adjoinSet (Set.range t) = K.adjoinSet (Set.range z)) ∧
    (Monomial K t (shift (finRotate m)) → Function.Injective t →
      n = m ∧ ∃ e : Fin n ≃ Fin m, (∀ i, z i = t (e i)) ∧
        ∀ i, e (finRotate n i) = finRotate m (e i)) ∧
    (∀ [NeZero m], ¬ Monomial K t (heightMap m)) :=
  ExpRel.first_entry arithmetic hK hs hn h hi hnew hd

/-- Super-roots with algebraic endpoint different from one or no earlier visit. -/
theorem height_width (arithmetic : Realization) {m : ℕ} [NeZero m] {t : Fin m → ℂ} {Y : ℂ}
    (hm : 2 ≤ m)
    (hy : IsAlgebraic ℚ (Complex.exp Y)) (hY : Complex.exp Y ≠ 1 ∨ ∀ i, t i ≠ Y)
    (ht : ∀ i, t i ≠ 0) (hi : ∀ q : ℚ, Complex.exp (t 0) ≠ (q : ℂ))
    (e : ∀ i, t 0 * Complex.exp (t i) = if finRotate m i = 0 then Y else t (finRotate m i)) :
    AlgebraicIndependent (tower m) t ∧ (∀ i, t i ∈ tower (m+1)) ∧
      Transcendental (tower m) (Complex.exp (t 0)) ∧ Complex.exp (t 0) ∈ tower (m+1) :=
  ExpRel.height_width arithmetic hm hy hY ht hi e

/-- A concrete family of exact widths at all heights at least three. -/
theorem real_heights (arithmetic : Realization) {m : ℕ} (hm : 2 ≤ m) (x : ℝ) (hx : 1 < x)
    (hx2 : x < 2) (he : powerTower x (m+1) = 2) :
    Transcendental (tower m) (x : ℂ) ∧ (x : ℂ) ∈ tower (m+1) :=
  ExpRel.real_heights arithmetic hm x hx hx2 he

/-- A five-row constant-weighted system supplying the real third super-root of two. -/
theorem super_root_counterexample (arithmetic : Realization) :
    ∃ r : ℝ, 0 < r ∧ r < Real.log 2 ∧ Real.exp r ^ (Real.exp r ^ Real.exp r) = (2 : ℝ) ∧
      (let u := (r : ℂ)
       let v := u * Complex.exp u
       let Y := (Real.log 2 : ℂ)
       let t := ![u, v, Y, u, v]
       let c := ![(1 : ℂ), 1, 2, 1, 1]
       AlgebraicIndependent (tower 2) ![u, v] ∧
       Transcendental (tower 2) (Complex.exp u) ∧ Complex.exp u ∈ tower 3 ∧
       (∀ i, u * Complex.exp (t i) =
         c i * (if finRotate 5 i = 0 then Y else t (finRotate 5 i))) ∧
       Step (tower 2) ((tower 2).adjoinSet (Set.range t)).acl t ∧
       (tower 2).adjoinSet (Set.range t) = (tower 2).adjoinSet (Set.range ![u, v])) :=
  ExpRel.super_root_counterexample arithmetic

theorem algebraic_block (arithmetic : Realization) {m : ℕ} {K : Base} {t : Fin m → ℂ} (hK : Rigid K)
    (h : ∀ i, IsAlgebraic (K.adjoinSet (Set.range t)) (Complex.exp (t i))) :
    Step K (K.adjoinSet (Set.range t)).acl t :=
  Step.of_algebraic_exp arithmetic hK h

theorem higher_log_width (arithmetic : Realization) {n : ℕ} (hn : 3 ≤ n) {b : ℂ}
    (he : IsAlgebraic ℚ (Complex.exp b)) {x : Fin n → ℂ}
    (hi : Function.Injective x) (eq : ∀ i, Complex.exp (b * x i) = x (finRotate n i)) :
    AlgebraicIndependent (tower n) x ∧ ∀ i, x i ∈ tower (n+1) :=
  ExpRel.higher_log_width arithmetic hn he hi eq

end ExpRel.Results
