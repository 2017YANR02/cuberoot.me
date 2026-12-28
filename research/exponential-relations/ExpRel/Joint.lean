import ExpRel.Matching

/-! # Joint independence of monomial blocks

The full system acts on a dependent sum, allowing the blocks to have
different lengths. Diagonal operators for the full system detect links
between coordinates in different blocks as well as within each block.
-/

noncomputable section
namespace ExpRel

variable {ι : Type} {β : ι → Type}

/-- Apply the exponent map for each block to its own coordinates. -/
def ExponentMap.blockDiagonal (M : ∀ a, ExponentMap (β a)) : ExponentMap (Σ a, β a) where
  B := {
    toFun v p := (M p.1).B (fun i => v ⟨p.1, i⟩) p.2
    map_add' v w := funext fun p =>
      congrFun (map_add (M p.1).B (fun i => v ⟨p.1, i⟩) (fun i => w ⟨p.1, i⟩)) p.2
    map_smul' c v := funext fun p =>
      congrFun (map_smul (M p.1).B c (fun i => v ⟨p.1, i⟩)) p.2 }
  inj := by
    intro v w e
    funext p
    obtain ⟨a, i⟩ := p
    have he : (fun j => v ⟨a, j⟩) = (fun j => w ⟨a, j⟩) :=
      (M a).inj (funext fun j => congrFun e ⟨a, j⟩)
    exact congrFun he i
  commute D v := funext fun p =>
    congrFun ((M p.1).commute D (fun i => v ⟨p.1, i⟩)) p.2

theorem Monomial.blockDiagonal {K : Base} {z : ∀ a, β a → ℂ} {M : ∀ a, ExponentMap (β a)}
    (h : ∀ a, Monomial K (z a) (M a)) :
    Monomial K (fun p : Σ a, β a => z p.1 p.2) (ExponentMap.blockDiagonal M) where
  nz p := (h p.1).nz p.2
  law D hd := funext fun p => congrFun ((h p.1).law D hd) p.2

/-- Full velocity spaces for the individual blocks suffice for joint algebraic
independence when no two blocks share a logarithmic differential. -/
theorem joint_of_unlinked [Finite ι] {n : ι → ℕ} {K : Base}
    {z : ∀ a, Fin (n a) → ℂ} {M : ∀ a, ExponentMap (Fin (n a))}
    (A : Realization) (hK : Rigid K) (h : ∀ a, Monomial K (z a) (M a))
    (ht : ∀ a, velocities K (z a) = ⊤)
    (hd : ∀ a b, a ≠ b → ∀ i j, ¬ Linked (z a i) (z b j)) :
    AlgebraicIndependent K (fun p : Σ a, Fin (n a) => z p.1 p.2) := by
  let u := fun p : Σ a, Fin (n a) => z p.1 p.2
  have sep (p q : Σ a, Fin (n a)) (hne : p ≠ q) : ¬ Linked (u p) (u q) := by
    obtain ⟨a, i⟩ := p
    obtain ⟨b, j⟩ := q
    by_cases hab : a = b
    · subst b
      intro e
      exact hne (congrArg (Sigma.mk a) (top_unlinked (ht a) (h a).nz (i := i) (j := j) e))
    · exact hd a b hab i j
  apply ai_of_top
  apply top_of_separates
  · rintro ⟨a, i⟩
    obtain ⟨v, hv, hi⟩ := top_active (ht a) i
    obtain ⟨D, hD, he⟩ := mem_velocities.mp hv
    exact ⟨D ∘ u, ⟨D, hD, fun _ => rfl⟩, fun hz => hi ((he i).symm.trans hz)⟩
  · intro p q hpq
    obtain ⟨D, hD⟩ := not_forall.mp (sep p q hpq)
    exact ⟨fun l => D (u l) / u l, hD, (Monomial.blockDiagonal h).diagonal A hK D⟩

/-- Blocks may overlap. If every link identifies equal values, their union
as a set is algebraically independent over the base. -/
theorem joint_of_links_equal [Finite ι] {n : ι → ℕ} {K : Base}
    {z : ∀ a, Fin (n a) → ℂ} {M : ∀ a, ExponentMap (Fin (n a))}
    (A : Realization) (hK : Rigid K) (h : ∀ a, Monomial K (z a) (M a))
    (ht : ∀ a, velocities K (z a) = ⊤)
    (hd : ∀ a b, ∀ i j, Linked (z a i) (z b j) → z a i = z b j) :
    AlgebraicIndependent K (fun x : Set.range (fun p : Σ a, Fin (n a) => z p.1 p.2) => x.val) := by
  let u := fun p : Σ a, Fin (n a) => z p.1 p.2
  let r := fun x : Set.range u => x.val
  have sep (x y : Set.range u) (hne : x ≠ y) : ¬ Linked x.val y.val := by
    obtain ⟨p, hp⟩ := x.property
    obtain ⟨q, hq⟩ := y.property
    intro link
    apply hne
    apply Subtype.ext
    rw [← hp, ← hq] at link ⊢
    exact hd p.1 q.1 p.2 q.2 link
  apply ai_of_top (z := r)
  apply top_of_separates
  · intro x
    obtain ⟨p, hp⟩ := x.property
    obtain ⟨v, hv, hi⟩ := top_active (ht p.1) p.2
    obtain ⟨D, hD, he⟩ := mem_velocities.mp hv
    refine ⟨D ∘ r, ⟨D, hD, fun _ => rfl⟩, ?_⟩
    change D x.val ≠ 0
    rw [← hp]
    exact fun hz => hi ((he p.2).symm.trans hz)
  · intro x y hxy
    obtain ⟨D, hD⟩ := not_forall.mp (sep x y hxy)
    refine ⟨fun w => D w.val / w.val, hD, ?_⟩
    intro v hv
    obtain ⟨E, hE, he⟩ := mem_velocities.mp hv
    -- Pull a velocity back to all occurrences and descend its diagonal image.
    have hv' : E ∘ u ∈ velocities K u := ⟨E, hE, fun _ => rfl⟩
    obtain ⟨F, hF, hf⟩ := mem_velocities.mp ((Monomial.blockDiagonal h).diagonal A hK D _ hv')
    refine ⟨F, hF, fun w => ?_⟩
    obtain ⟨p, hp⟩ := w.property
    change F w.val = D w.val / w.val * v w
    rw [← he w]
    change F w.val = D w.val / w.val * E w.val
    rw [← hp]
    exact hf p

end ExpRel
