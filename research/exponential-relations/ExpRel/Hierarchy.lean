import ExpRel.Rotation
import ExpRel.Shape
import ExpRel.Blocks

/-! # Simultaneous width bounds, first entry, and the critical case

No restriction is put on the number of previous blocks. We can even start
from a field in the tower and replay all the other constructions over it.
-/

noncomputable section
namespace ExpRel
open IntermediateField

variable {ι : Type} {K L : Base} {z c : ι → ℂ} {σ : Equiv.Perm ι}
    {n m : ℕ} {t : Fin m → ℂ}

theorem Step.rigid (hs : Step K L t) (hK : Rigid K) : Rigid L := by
  intro D he
  exact hs.kill D (hK D fun x hx => he x (hs.le hx)) fun i => he _ (hs.mem i)

/-- Each orbit contains at least n vertices, measured in the forward direction. -/
def LongOrbits (σ : Equiv.Perm ι) (n : ℕ) : Prop :=
  ∀ i, ∃ a : Fin n → ι, Function.Injective a ∧ ∀ j, ∃ k : ℕ, a j = σ^[k] i

theorem long_finRotate (n : ℕ) : LongOrbits (finRotate n) n := by
  intro i
  let : NeZero n := i.neZero
  refine ⟨id, Function.injective_id, fun j => ⟨(j - i).val, ?_⟩⟩
  rw [← finCycle_eq_finRotate_iterate, finCycle_apply, add_sub_cancel, id_eq]

theorem top_restrict {κ : Type} {a : κ → ι} (ha : Function.Injective a)
    (ht : velocities K z = ⊤) : velocities K (z ∘ a) = ⊤ := by
  apply eq_top_iff.mpr
  intro v _
  obtain ⟨D, hd, e⟩ := mem_velocities.mp
    (show Function.extend a v 0 ∈ velocities K z by rw [ht]; trivial)
  exact ⟨D, hd, fun j => (e (a j)).trans (ha.extend_apply v 0 j)⟩

variable [Finite ι]

/-- Loss of *one* coordinate makes a whole orbit stationary. -/
theorem Rotation.preserve (h : Rotation K z σ c) (A : Realization) (hK : Rigid K)
    (sep : Separated c) (ho : LongOrbits σ n) (hs : Step K L t) (hm : m < n)
    (ht : velocities K z = ⊤) : velocities L z = ⊤ := by
  have hL := hs.rigid hK
  have g := h.mono hs.le
  apply g.full A hL sep
  intro i
  by_contra hi
  have inactive (k : ℕ) : ¬ Active (velocities L z) (σ^[k] i) := by
    induction k with
    | zero => exact hi
    | succ k ih =>
      rw [Function.iterate_succ_apply']
      exact fun he => ih (g.prev_active A hL _ he)
  obtain ⟨a, ha, he⟩ := ho i
  have hb : velocities L (z ∘ a) = ⊥ := by
    apply eq_bot_iff.mpr
    intro v hv
    obtain ⟨D, hd, e⟩ := mem_velocities.mp hv
    rw [Submodule.mem_bot]
    funext j
    obtain ⟨k, hk⟩ := he j
    by_contra hvj
    exact inactive k ⟨fun l => D (z l), ⟨D, hd, fun _ => rfl⟩, by
      rw [← hk]; exact fun hz => hvj ((e j).symm.trans hz)⟩
  have bound := width_bound hs (top_restrict ha ht) hb
  rw [Fintype.card_fin] at bound
  exact (not_le.mpr hm) bound

/-- Independence over the entire tower, simultaneously across different cycles. -/
theorem Rotation.over_tower (h : Rotation K z σ c) (A : Realization)
    (hK : Built n K) (sep : Separated c) (ho : LongOrbits σ n)
    (ht : velocities K z = ⊤) : AlgebraicIndependent (tower n) z := by
  apply ai_tower
  intro F hF
  suffices velocities (K ⊔ F) z = ⊤ from (ai_of_top this).mono_base le_sup_right
  induction hF with
  | base => simpa using ht
  | step hF hm s ih =>
    exact (h.mono le_sup_left).preserve A (hK.sup hF).rigid sep ho (s.sup_left K) hm ih

/-- A first dependence in a single cycle costs its entire length. In the
equality case the argument fields agree before taking algebraic closures. -/
theorem Rotation.entry {x d : Fin n → ℂ} (h : Rotation K x (finRotate n) d)
    (A : Realization) (hK : Rigid K) (sep : Separated d) (hs : Step K L t)
    (ht : velocities K x = ⊤) (hd : ¬ AlgebraicIndependent L x) :
    n ≤ m ∧ (∀ i, x i ∈ K.adjoinSet (Set.range t)) ∧
      (n = m → K.adjoinSet (Set.range t) = K.adjoinSet (Set.range x)) := by
  have hb := ((h.mono hs.le).dichotomy A (hs.rigid hK) sep).resolve_right
    (fun e => hd (ai_of_top e))
  refine ⟨by simpa only [Fintype.card_fin] using width_bound hs ht hb,
    hs.contains A hK h.controlled hb, fun he => ?_⟩
  exact exact_shape A hK h.controlled hs ht hb ((Fintype.card_fin n).trans he)

/-- The matching upper bound adds all arguments in one block. -/
theorem Rotation.obtainable {x d : Fin n → ℂ} (h : Rotation K x (finRotate n) d)
    (A : Realization) (hK : Built (n+1) K) (i : Fin n) : x i ∈ tower (n+1) := by
  have s := Step.of_controlled A hK.rigid h.controlled
  exact (hK.step (Nat.lt_succ_self n) s).le_tower (s.mem i)

end ExpRel
