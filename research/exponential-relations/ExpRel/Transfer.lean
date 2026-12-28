import ExpRel.Space

/-! # Transfer along the exponential graph

For a tuple whose exponential coordinates are algebraic over the tuple and
the base, evaluation of ordinary derivations and evaluation of their defects
have the same range and kernel. No transcendence basis for the tuple is chosen.
-/

noncomputable section
namespace ExpRel
open OAI.NumberTheory.Transcendence.FieldDerivation

private theorem range_kernel_swap {A B : Type} [AddCommGroup A] [Module ℂ A]
    [AddCommGroup B] [Module ℂ B] [FiniteDimensional ℂ B]
    (f g : A →ₗ[ℂ] B) (hr : f.range ≤ g.range) (hk : f.ker ≤ g.ker) :
    f.range = g.range ∧ f.ker = g.ker := by
  obtain ⟨s, hs⟩ := g.rangeRestrict.exists_rightInverse_of_surjective
    g.range_rangeRestrict
  have hsg (x : g.range) : g (s x) = x.val := congrArg Subtype.val (DFunLike.congr_fun hs x)
  let T := f.rangeRestrict.comp s
  have hi : Function.Injective T := by
    apply (injective_iff_map_eq_zero _).mpr
    intro x hx
    have h : g (s x) = 0 := hk (show f (s x) = 0 from congrArg Subtype.val hx)
    exact Subtype.ext ((hsg x).symm.trans h)
  have he := Submodule.eq_of_le_of_finrank_le hr
    (LinearMap.finrank_le_finrank_of_injective hi)
  refine ⟨he, le_antisymm hk ?_⟩
  have hu : Function.Surjective T :=
    (LinearMap.injective_iff_surjective_of_finrank_eq_finrank (congrArg (fun V : Submodule ℂ B =>
      Module.finrank ℂ V) he.symm)).mp hi
  intro a ha
  obtain ⟨x, hx⟩ := hu (f.rangeRestrict a)
  have hf : f (s x) = f a := congrArg Subtype.val hx
  have hg : g (s x - a) = 0 := hk (by rw [LinearMap.mem_ker, map_sub, hf, sub_self])
  rw [map_sub, hsg, LinearMap.mem_ker.mp ha, sub_zero] at hg
  rw [show x = 0 from Subtype.ext hg, map_zero, map_zero] at hf
  exact hf.symm

variable {ι : Type} {K : Base} {z : ι → ℂ}

/-- The logarithmic derivatives of the exponential coordinates are determined
by the velocities of the arguments. -/
def Controlled (K : Base) (z : ι → ℂ) : Prop :=
  ∀ D : Der, Kills D K → (∀ i, D (z i) = 0) → ∀ i, D (Complex.exp (z i)) = 0

def fixedDer (K : Base) : Submodule ℂ Der where
  carrier := {D | Kills D K}
  zero_mem' := fun _ _ => rfl
  add_mem' := fun {D E} h g x hx => by
    rw [Derivation.add_apply, h x hx, g x hx, zero_add]
  smul_mem' := fun c D h x hx => by rw [Derivation.smul_apply, h x hx, smul_zero]

def evaluate (K : Base) (z : ι → ℂ) : fixedDer K →ₗ[ℂ] (ι → ℂ) where
  toFun D i := D.val (z i)
  map_add' _ _ := rfl
  map_smul' _ _ := rfl

def defects (K : Base) (z : ι → ℂ) : fixedDer K →ₗ[ℂ] (ι → ℂ) where
  toFun D i := defect D.val (z i)
  map_add' D E := by
    funext i
    simp only [defect, Submodule.coe_add, Derivation.add_apply, Pi.add_apply, add_div,
      add_sub_add_comm]
  map_smul' c D := by
    funext i
    simp only [defect, SetLike.val_smul, Derivation.smul_apply, Pi.smul_apply,
      RingHom.id_apply, smul_eq_mul, mul_div_assoc, mul_sub]

theorem transfer [Finite ι] (A : Realization) (hK : Rigid K) (hz : Controlled K z) :
    (evaluate K z).range = (defects K z).range ∧ (evaluate K z).ker = (defects K z).ker := by
  apply range_kernel_swap
  · rintro _ ⟨D, rfl⟩
    obtain ⟨E, he⟩ := A D.val.toLinearMap.toAddMonoidHom
    have hE : Kills E K := hK E fun x hx => (he x).trans (D.property x hx)
    exact ⟨⟨E, hE⟩, funext fun i => he (z i)⟩
  · intro D h
    have hd (i : ι) : D.val (z i) = 0 := congrFun (LinearMap.mem_ker.mp h) i
    apply LinearMap.mem_ker.mpr
    funext i
    change defect D.val (z i) = 0
    rw [defect, hd, hz D.val D.property hd i, zero_div, sub_zero]

theorem additive_velocity [Finite ι] (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (f : ℂ →+ ℂ) (hf : ∀ x ∈ K, f x = 0) : (fun i => f (z i)) ∈ velocities K z := by
  obtain ⟨E, h⟩ := A f
  have he : Kills E K := hK E fun x hx => (h x).trans (hf x hx)
  have hr : (fun i => f (z i)) ∈ (defects K z).range := ⟨⟨E, he⟩, funext fun i => h (z i)⟩
  rw [← (transfer A hK hz).1] at hr
  obtain ⟨D, hD⟩ := hr
  exact ⟨D.val, D.property, congrFun hD⟩

theorem derivative_velocity [Finite ι] (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (D : Der) {v : ι → ℂ} (hv : v ∈ velocities K z) :
    (fun i => D (v i)) ∈ velocities K z := by
  obtain ⟨E, he, h⟩ := mem_velocities.mp hv
  simp_rw [← h]
  exact additive_velocity A hK hz (D.toLinearMap.toAddMonoidHom.comp
    E.toLinearMap.toAddMonoidHom) (fun x hx => show D (E x) = 0 by rw [he x hx, map_zero])

theorem log_velocity [Finite ι] (A : Realization) (hK : Rigid K) (hz : Controlled K z)
    (D : Der) (hD : Kills D K) :
    (fun i => D (Complex.exp (z i)) / Complex.exp (z i)) ∈ velocities K z := by
  have hr := LinearMap.mem_range_self (defects K z) (⟨D, hD⟩ : fixedDer K)
  rw [← (transfer A hK hz).1] at hr
  obtain ⟨E, hE⟩ := hr
  exact ⟨D - E.val, fun x hx => by rw [Derivation.sub_apply, hD x hx, E.property x hx, sub_zero],
    fun i => by
      have h : E.val (z i) = defect D (z i) := congrFun hE i
      rw [Derivation.sub_apply, h, defect, sub_sub_cancel]⟩

end ExpRel
