import ExpRel.LinearCycles

/-! # Cycles of an exponential map with algebraic base -/

namespace ExpRel

open OAI.NumberTheory.Transcendence.FieldDerivation

/-- A block consisting of one logarithm can suppress an argument only if
it is a rational multiple of that logarithm. -/
theorem active_over_log {ι : Type} [Finite ι] {K : Base} {b : ℂ} {z : ι → ℂ}
    (A : Realization) (s : Step ⊥ K (fun _ : Fin 1 => b)) (hc : Controlled K z)
    (i : ι) (hi : z i ∉ Submodule.span ℚ ({b} : Set ℂ)) : Active (velocities K z) i := by
  rw [← Subspace.forall_mem_dualAnnihilator_apply_eq_zero_iff] at hi
  push Not at hi
  obtain ⟨φ, hφ, hne⟩ := hi
  have hb := (Submodule.mem_dualAnnihilator _).mp hφ b
    (Submodule.mem_span_singleton_self b)
  let f := (algebraMap ℚ ℂ).toAddMonoidHom.comp φ.toAddMonoidHom
  obtain ⟨D, hd⟩ := A f
  have hD : Kills D ⊥ := by
    intro x hx
    obtain ⟨q, rfl⟩ := IntermediateField.mem_bot.mp hx
    exact D.map_algebraMap q
  have hk : Kills D K := s.kill D hD fun _ => (hd b).trans (by
    change algebraMap ℚ ℂ (φ b) = 0
    rw [hb, map_zero])
  have hv : (fun j => f (z j)) ∈ (defects K z).range :=
    ⟨⟨D, hk⟩, funext fun j => hd (z j)⟩
  rw [← (transfer A (s.rigid bot_rigid) hc).1] at hv
  obtain ⟨E, hE⟩ := hv
  refine ⟨fun j => f (z j), ⟨E.val, E.property, congrFun hE⟩, ?_⟩
  exact (map_ne_zero_iff (algebraMap ℚ ℂ) (algebraMap ℚ ℂ).injective).mpr hne

/-- Exact simultaneous width of a distinct cycle of x ↦ exp(b x), where
exp(b) is algebraic and at least one vertex is not rational. The branch
of the logarithm b is arbitrary. -/
theorem log_base_width {n : ℕ} (A : Realization) (hw : 2 ≤ n) {b : ℂ}
    (hb : b ≠ 0) (he : IsAlgebraic ℚ (Complex.exp b)) {x : Fin n → ℂ}
    (hi : Function.Injective x) (eq : ∀ i, Complex.exp (b * x i) = x (finRotate n i))
    (hir : ∃ i, ∀ q : ℚ, x i ≠ (q : ℂ)) :
    AlgebraicIndependent (tower n) x ∧ ∀ i, x i ∈ tower (n + 1) := by
  let t := fun _ : Fin 1 => b
  let K := ((⊥ : Base).adjoinSet (Set.range t)).acl
  have s : Step ⊥ K t := Step.of_controlled A bot_rigid
    (fun D _ _ _ => deriv_zero_of_isAlgebraic D he)
  have hK : Built n K := Built.base.step hw s
  have hbK : b ∈ K := s.mem 0
  let z := fun i => b * x i
  have hn (i) : z i ≠ 0 := by
    obtain ⟨j, rfl⟩ := (finRotate n).surjective i
    exact mul_ne_zero hb (by rw [← eq]; exact Complex.exp_ne_zero _)
  have hz : Function.Injective z := fun _ _ h => hi (mul_left_cancel₀ hb h)
  have rot : Rotation K z (finRotate n) (fun i => (z (finRotate n i))⁻¹) :=
    multiplier_rotation (a := fun _ => b) (fun _ hD _ => hD b hbK)
      (fun i => by simp only [z, eq]) hn
  obtain ⟨j, hj⟩ := hir
  have seed : Active (velocities K z) j := by
    apply active_over_log A s rot.controlled
    intro h
    obtain ⟨q, hq⟩ := Submodule.mem_span_singleton.mp h
    rw [Rat.smul_def, mul_comm] at hq
    exact hj q (mul_left_cancel₀ hb hq.symm)
  have ha := cycle_propagate (rot.prev_active A hK.rigid) j seed
  have sep := multiplier_separation A hK.rigid rot hn hz ha
  have hai := rot.over_tower A hK sep (long_finRotate n) (rot.full A hK.rigid sep ha)
  constructor
  · apply algebraicIndependent_iff_deriv.mpr
    intro v
    obtain ⟨D, hD⟩ := derivation_of_independent hai (fun i => b * v i)
    have hd : D b = 0 := D.map_algebraMap (⟨b, hK.le_tower hbK⟩ : tower n)
    refine ⟨D, fun i => mul_left_cancel₀ hb ?_⟩
    simpa only [z, D.leibniz, hd, mul_zero, add_zero, smul_eq_mul] using hD i
  · intro i
    have hK' := hK.mono (Nat.le_succ n)
    have hx := (tower (n+1)).div_mem (rot.obtainable A hK' i) (hK'.le_tower hbK)
    simpa only [z, mul_div_cancel_left₀ _ hb] using hx

end ExpRel
