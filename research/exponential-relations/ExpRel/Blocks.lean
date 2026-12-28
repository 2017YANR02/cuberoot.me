import ExpRel.Transfer
import ExpRel.Regular
import ExpRel.TowerClosure

/-! # Algebraic, exponential and simultaneous adjunctions

Control of the exponentials by the arguments suffices for a block, even if
the chosen equations have a singular Jacobian. The only use of the
realization theorem here is through equality of the two kernels in transfer.
-/

namespace ExpRel

open IntermediateField

/-- Algebraic adjunctions use no exponential arguments. -/
theorem Step.algebraic (K : Base) : Step K K.acl (Fin.elim0 : Fin 0 → ℂ) where
  le := le_acl _
  mem i := Fin.elim0 i
  kill _ hK _ := by
    simpa only [adjoinSet_empty] using hK.adjoin_acl (S := ∅) (by simp)

/-- Exponentiating an element already in the base requires only its chain rule. -/
theorem Step.exp {K : Base} {x : ℂ} (hx : x ∈ K) :
    Step K (K.adjoinSet {Complex.exp x}).acl (fun _ : Fin 1 => x) where
  le := (le_adjoinSet ..).trans (le_acl _)
  mem _ := le_acl _ (le_adjoinSet _ _ hx)
  kill D hK ht := by
    apply hK.adjoin_acl
    rintro y (rfl : y = Complex.exp x)
    have h := (div_eq_iff (Complex.exp_ne_zero _)).mp (sub_eq_zero.mp (ht 0)).symm
    exact h.trans (by rw [hK x hx, zero_mul])

/-- Over a rigid base, zero defects imply zero velocities on any finite
controlled tuple. Thus adjoining the tuple and taking its relative algebraic
closure constitutes a single block. -/
theorem Step.of_controlled {m : ℕ} {K : Base} {t : Fin m → ℂ}
    (A : Realization) (hK : Rigid K) (ht : Controlled K t) :
    Step K (K.adjoinSet (Set.range t)).acl t where
  le := (le_adjoinSet ..).trans (le_acl _)
  mem i := le_acl _ (subset_adjoinSet _ _ (Set.mem_range_self i))
  kill D hD hd := by
    have h : (⟨D, hD⟩ : fixedDer K) ∈ (evaluate K t).ker := by
      rw [(transfer A hK ht).2]
      exact LinearMap.mem_ker.mpr (funext hd)
    apply hD.adjoin_acl
    rintro _ ⟨i, rfl⟩
    exact congrFun (LinearMap.mem_ker.mp h) i

/-- The exponentials may be algebraic over the entire tuple, with arbitrary
algebraic relations among its entries. -/
theorem Step.of_algebraic_exp {m : ℕ} {K : Base} {t : Fin m → ℂ}
    (A : Realization) (hK : Rigid K)
    (h : ∀ i, IsAlgebraic (K.adjoinSet (Set.range t)) (Complex.exp (t i))) :
    Step K (K.adjoinSet (Set.range t)).acl t := by
  apply Step.of_controlled A hK
  intro D hD ht i
  have hk : Kills D (K.adjoinSet (Set.range t)).acl := hD.adjoin_acl (by
    rintro _ ⟨j, rfl⟩
    exact ht j)
  exact hk _ (mem_acl.mpr (h i))

end ExpRel
