import ExpRel.Hierarchy
import ExpRel.Ratio
import ExpRel.Existence

/-! # Exponential cycles with arbitrary fixed nonzero multipliers

Distinctness suffices. A pairwise non-proportionality hypothesis is not
required. Even the multipliers may change from edge to edge.
-/
noncomputable section
namespace ExpRel
open OAI.NumberTheory.Transcendence.FieldDerivation
variable {ι : Type} {K : Base} {z a : ι → ℂ} {σ : Equiv.Perm ι} {n : ℕ}

/-- The logarithmic derivative of an algebraic multiple of the next coordinate. -/
theorem multiplier_rotation
    (ha : ∀ D : Der, Kills D K → ∀ i, D (a i) = 0)
    (eq : ∀ i, z (σ i) = a i * Complex.exp (z i)) (hn : ∀ i, z i ≠ 0) :
    Rotation K z σ (fun i => (z (σ i))⁻¹) := by
  refine ⟨fun i => inv_ne_zero (hn _), ?_⟩
  intro D hD i
  rw [← div_eq_inv_mul, div_eq_div_iff (Complex.exp_ne_zero _) (hn _),
    eq i, D.leibniz, ha D hD i, smul_zero, add_zero, smul_eq_mul]
  ring

variable [Finite ι]

/-- Slope separation follows from the equations and activity alone. -/
theorem multiplier_separation (A : Realization) (hK : Rigid K)
    (h : Rotation K z σ (fun i => (z (σ i))⁻¹))
    (hn : ∀ i, z i ≠ 0) (hi : Function.Injective z)
    (ha : ∀ i, Active (velocities K z) i) :
    Separated (fun i => (z (σ i))⁻¹) := by
  have hr (v) (hv : v ∈ velocities K z) :
      (fun i => v (σ i) / z (σ i)) ∈ velocities K z := by
    simp_rw [div_eq_inv_mul]
    exact h.forward A hK _ hv
  intro i j hij
  obtain ⟨D, he⟩ := log_separation A hK h.controlled hn hi σ ha hr _ _
    (σ.injective.ne hij)
  have hinv (k : ι) : D (z k)⁻¹ / (z k)⁻¹ = -(D (z k) / z k) := by
    rw [D.leibniz_inv, smul_eq_mul]
    have := hn k
    field_simp
  exact ⟨D, fun H => he (neg_injective ((hinv _).symm.trans (H.trans (hinv _))))⟩

theorem bot_rigid : Rigid ⊥ := Built.rigid (Built.base (n := 1))

/-- On an absolutely controlled tuple, the identity additive map is itself
an attainable velocity vector. -/
theorem euler_velocity (A : Realization) (hc : Controlled ⊥ z) :
    z ∈ velocities ⊥ z := by
  obtain ⟨D, he⟩ := A (.id ℂ)
  have hD : Kills D ⊥ := by
    intro x hx
    obtain ⟨q, rfl⟩ := IntermediateField.mem_bot.mp hx
    exact D.map_algebraMap q
  have hr : z ∈ (defects ⊥ z).range := ⟨⟨D, hD⟩, funext fun i => he (z i)⟩
  rw [← (transfer A bot_rigid hc).1] at hr
  obtain ⟨E, hE⟩ := hr
  exact ⟨E.val, E.property, congrFun hE⟩

theorem algebraic_multipliers (A : Realization) (ha : ∀ i, IsAlgebraic ℚ (a i))
    (eq : ∀ i, z (σ i) = a i * Complex.exp (z i)) (hn : ∀ i, z i ≠ 0)
    (hi : Function.Injective z) (ho : LongOrbits σ n) : AlgebraicIndependent (tower n) z := by
  have h : Rotation ⊥ z σ (fun i => (z (σ i))⁻¹) :=
    multiplier_rotation (fun D _ i => deriv_zero_of_isAlgebraic D (ha i)) eq hn
  have ha' (i : ι) : Active (velocities ⊥ z) i :=
    ⟨z, euler_velocity A h.controlled, hn i⟩
  have sep := multiplier_separation A bot_rigid h hn hi ha'
  exact h.over_tower A .base sep ho (h.full A bot_rigid sep ha')

/-- All distinct vertices in any finite family of sufficiently long cycles. -/
theorem exponential_permutation (A : Realization) (eq : ∀ i, Complex.exp (z i) = z (σ i))
    (hi : Function.Injective z) (ho : LongOrbits σ n) : AlgebraicIndependent (tower n) z := by
  apply algebraic_multipliers (a := fun _ => 1) A (fun _ => isAlgebraic_one)
    (fun i => by rw [one_mul, eq]) _ hi ho
  intro i
  obtain ⟨j, rfl⟩ := σ.surjective i
  rw [← eq]
  exact Complex.exp_ne_zero _

/-- Exact simultaneous width of every point of a cycle of the ordinary exponential. -/
theorem period_width (A : Realization) {x : Fin n → ℂ} (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (x i) = x (finRotate n i)) :
    AlgebraicIndependent (tower n) x ∧ ∀ i, x i ∈ tower (n + 1) := by
  refine ⟨exponential_permutation A eq hi (long_finRotate n), ?_⟩
  have h : Controlled ⊥ x := fun D _ hv i => by rw [eq]; exact hv _
  have s := Step.of_controlled A bot_rigid h
  exact fun i => ((Built.base (n := n+1)).step (Nat.lt_succ_self n) s).le_tower (s.mem i)

/-- The hierarchy is strictly increasing at every positive cutoff. -/
theorem strict_width (A : Realization) (n : ℕ) [NeZero n] : tower n < tower (n+1) := by
  obtain ⟨z, hi, he⟩ := exists_exact_cycle n
  obtain ⟨h, g⟩ := period_width A hi he
  refine lt_of_le_not_ge (tower_mono (Nat.le_succ n)) fun hc => ?_
  exact h.transcendental 0 (show IsAlgebraic (tower n) (z 0) from
    isAlgebraic_algebraMap (x := (⟨z 0, hc (g 0)⟩ : tower n)))

end ExpRel
