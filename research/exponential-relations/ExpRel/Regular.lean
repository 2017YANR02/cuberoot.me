import ExpRel.Basic

/-! # Nonsingular systems give differential adjunctions

For a polynomial system in the arguments and their exponentials the
Jacobian has one column per argument. The chain rule is imposed only at
the listed arguments. No continuity of the field derivation is needed.
-/

noncomputable section

namespace ExpRel

open MvPolynomial IntermediateField OAI.NumberTheory.Transcendence.FieldDerivation

variable {K : Base} {m : ℕ}

/-- Evaluate the additive variables first and the exponential variables second. -/
def expPoint (t : Fin m → ℂ) : Fin m ⊕ Fin m → ℂ := Sum.elim t (Complex.exp ∘ t)

/-- The Jacobian of `P(t, exp t)`, with equations as rows and arguments as columns. -/
def expJacobian (t : Fin m → ℂ) (P : Fin m → MvPolynomial (Fin m ⊕ Fin m) K) :
    Matrix (Fin m) (Fin m) ℂ :=
  Matrix.of fun i j =>
    aeval (expPoint t) (pderiv (Sum.inl j) (P i)) +
      Complex.exp (t j) * aeval (expPoint t) (pderiv (Sum.inr j) (P i))

private theorem apply_aeval {σ : Type} [Fintype σ] (D : Der) (hK : Kills D K)
    (x : σ → ℂ) (p : MvPolynomial σ K) :
    D (aeval x p) = ∑ j, aeval x (pderiv j p) * D (x j) := by
  classical
  induction p using MvPolynomial.induction_on with
  | C a =>
    rw [aeval_C]
    change D a.val = _
    simp [hK _ a.property]
  | add p q hp hq =>
    simp only [map_add, add_mul, Finset.sum_add_distrib, hp, hq]
  | mul_X p i hp =>
    rw [map_mul, D.leibniz, smul_eq_mul, smul_eq_mul, aeval_X, hp]
    simp only [pderiv_mul, map_add, map_mul, aeval_X, add_mul, Finset.sum_add_distrib]
    rw [add_comm, Finset.mul_sum]
    congr 1
    · apply Finset.sum_congr rfl
      intro j _
      ring
    · rw [Finset.sum_eq_single i]
      · rw [pderiv_X_self, map_one, mul_one]
      · intro j _ hj
        rw [pderiv_X_of_ne hj.symm, map_zero, mul_zero, zero_mul]
      · simp

/-- Under the exponential chain rules, the increments obey the Jacobian system. -/
theorem expJacobian_mulVec (D : Der) (hK : Kills D K) (t : Fin m → ℂ)
    (P : Fin m → MvPolynomial (Fin m ⊕ Fin m) K) (ht : ∀ i, defect D (t i) = 0) :
    (expJacobian t P).mulVec (D ∘ t) = fun i => D (aeval (expPoint t) (P i)) := by
  funext i
  rw [Matrix.mulVec, dotProduct, apply_aeval D hK, Fintype.sum_sum_type, ← Finset.sum_add_distrib]
  refine Finset.sum_congr rfl fun j _ => ?_
  have h : D (Complex.exp (t j)) = D (t j) * Complex.exp (t j) :=
    (div_eq_iff (Complex.exp_ne_zero _)).mp (sub_eq_zero.mp (ht j)).symm
  simp only [expJacobian, Matrix.of_apply, expPoint, Sum.elim_inl, Sum.elim_inr,
    Function.comp_apply, h]
  ring

/-- Annihilation extends to the relative algebraic closure of the generated field. -/
theorem Kills.adjoin_acl {D : Der} (hK : Kills D K) {S : Set ℂ} (hS : ∀ x ∈ S, D x = 0) :
    Kills D (K.adjoinSet S).acl := by
  intro x hx
  rw [adjoinSet_eq, ← adjoin_self ℚ (K := K), ← adjoin_union, mem_acl] at hx
  exact deriv_zero_of_isAlgebraic_adjoin hx fun y hy => hy.elim (hK y) (hS y)

/-- Every nonsingular square system gives a step of width `m`, including all
values algebraic over its arguments, exponentials and coefficient field. -/
theorem Step.of_regular (t : Fin m → ℂ) (P : Fin m → MvPolynomial (Fin m ⊕ Fin m) K)
    (hzero : ∀ i, aeval (expPoint t) (P i) = 0)
    (hdet : (expJacobian t P).det ≠ 0) :
    Step K (K.adjoinSet (Set.range (expPoint t))).acl t where
  le := (le_adjoinSet ..).trans (le_acl _)
  mem i := le_acl _ (subset_adjoinSet _ _ (Set.mem_range_self (Sum.inl i)))
  kill D hK ht := by
    have h : D ∘ t = 0 := by
      apply Matrix.eq_zero_of_mulVec_eq_zero hdet
      rw [expJacobian_mulVec D hK t P ht]
      funext i
      rw [hzero, map_zero, Pi.zero_apply]
    apply hK.adjoin_acl
    rintro _ ⟨i, rfl⟩
    cases i with
    | inl j => exact congrFun h j
    | inr j =>
      have hz : D (t j) = 0 := congrFun h j
      have he := (div_eq_iff (Complex.exp_ne_zero _)).mp (sub_eq_zero.mp (ht j)).symm
      rw [hz, zero_mul] at he
      exact he

end ExpRel
