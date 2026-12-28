import ExpRel.Rotation

/-! # Monomial systems with invertible exponent map

The coefficients of the linear map on logarithmic velocities are constant
for all rational derivations. The coefficient field of the equations may be
much larger. This distinction is useful when comparing two different blocks.
-/

noncomputable section
namespace ExpRel

/-- Two nonzero quantities lie on the same line over the algebraic numbers. -/
def Linked (x y : ℂ) : Prop := ∀ D : Der, D x / x = D y / y

theorem Linked.refl (x : ℂ) : Linked x x := fun _ => rfl
theorem Linked.symm {x y : ℂ} (h : Linked x y) : Linked y x := fun D => (h D).symm
theorem Linked.trans {x y w : ℂ} (h : Linked x y) (g : Linked y w) : Linked x w :=
  fun D => (h D).trans (g D)

variable {ι κ : Type} {K L : Base} {z : ι → ℂ} {u : κ → ℂ}

structure ExponentMap (ι : Type) where
  B : (ι → ℂ) →ₗ[ℂ] (ι → ℂ)
  inj : Function.Injective B
  commute : ∀ (D : Der) (v : ι → ℂ), (fun i => D (B v i)) = B (fun i => D (v i))

structure Monomial (K : Base) (z : ι → ℂ) (M : ExponentMap ι) : Prop where
  nz : ∀ i, z i ≠ 0
  law : ∀ D : Der, Kills D K →
    (fun i => D (Complex.exp (z i)) / Complex.exp (z i)) = M.B (fun i => D (z i) / z i)

def ExponentMap.shift (σ : Equiv.Perm ι) : ExponentMap ι where
  B := LinearMap.pi fun i => LinearMap.proj (σ i)
  inj := fun _ _ h => funext fun i => by
    obtain ⟨j, rfl⟩ := σ.surjective i
    exact congrFun h j
  commute _ _ := rfl

def ExponentMap.pair (M : ExponentMap ι) (N : ExponentMap κ) : ExponentMap (ι ⊕ κ) where
  B := {
    toFun v := Sum.elim (M.B (v ∘ Sum.inl)) (N.B (v ∘ Sum.inr))
    map_add' v w := by
      have h (l : ι → ι ⊕ κ) : (v + w) ∘ l = v ∘ l + w ∘ l := rfl
      have g (l : κ → ι ⊕ κ) : (v + w) ∘ l = v ∘ l + w ∘ l := rfl
      funext i
      cases i <;> simp [h, g]
    map_smul' a v := by
      have h (l : ι → ι ⊕ κ) : (a • v) ∘ l = a • (v ∘ l) := rfl
      have g (l : κ → ι ⊕ κ) : (a • v) ∘ l = a • (v ∘ l) := rfl
      funext i
      cases i <;> simp [h, g] }
  inj := by
    intro v w e
    have h : v ∘ Sum.inl = w ∘ Sum.inl := M.inj (funext fun i => congrFun e (.inl i))
    have g : v ∘ Sum.inr = w ∘ Sum.inr := N.inj (funext fun i => congrFun e (.inr i))
    exact funext fun i => Sum.rec (fun j => congrFun h j) (fun j => congrFun g j) i
  commute D v := by
    funext i
    cases i with
    | inl i => exact congrFun (M.commute D (v ∘ Sum.inl)) i
    | inr i => exact congrFun (N.commute D (v ∘ Sum.inr)) i

variable {M : ExponentMap ι} {N : ExponentMap κ}

theorem Monomial.pair (h : Monomial K z M) (g : Monomial K u N) :
    Monomial K (Sum.elim z u) (M.pair N) where
  nz := fun i => by cases i with
    | inl i => exact h.nz i
    | inr i => exact g.nz i
  law D hd := by
    funext i
    cases i with
    | inl i => exact congrFun (h.law D hd) i
    | inr i => exact congrFun (g.law D hd) i

theorem Monomial.controlled (h : Monomial K z M) : Controlled K z := by
  intro D hd hv i
  have e := h.law D hd
  simp_rw [hv, zero_div] at e
  rw [show (fun _ : ι => (0 : ℂ)) = 0 from rfl, map_zero] at e
  exact (div_eq_zero_iff.mp (congrFun e i)).resolve_right (Complex.exp_ne_zero _)

theorem Monomial.mono (h : Monomial K z M) (he : K ≤ L) : Monomial L z M :=
  ⟨h.nz, fun D hd => h.law D (fun x hx => hd x (he hx))⟩

end ExpRel
