import ExpRel.Basic

/-! # Finite adjunctions, composita and passage to the full tower

A block can be replayed over a larger initial field by taking composita.
Consequently any finite tuple of coefficients in the full tower already
occurs in one finite construction.
-/

namespace ExpRel

open IntermediateField

theorem Built.rigid {n : ℕ} {K : Base} (h : Built n K) : Rigid K := by
  induction h with
  | base =>
    intro D _ x hx
    obtain ⟨q, rfl⟩ := mem_bot.mp hx
    exact D.map_algebraMap q
  | step _ _ s ih =>
    intro D hD
    exact s.kill D (ih D fun x hx => hD x (s.le hx)) fun i => hD _ (s.mem i)

private theorem kills_sup {D : Der} {K L : Base} (h : Kills D K) (g : Kills D L) :
    Kills D (K ⊔ L) := by
  intro x hx
  rw [← adjoin_self ℚ (K := K), ← adjoin_self ℚ (K := L), ← adjoin_union] at hx
  induction hx using adjoin_induction with
  | mem x hx => exact hx.elim (h x) (g x)
  | algebraMap q => exact D.map_algebraMap q
  | add x y _ _ hx hy => rw [map_add, hx, hy, add_zero]
  | mul x y _ _ hx hy => rw [D.leibniz, hx, hy, smul_zero, smul_zero, add_zero]
  | inv x _ hx => rw [D.leibniz_inv, hx, smul_zero]

/-- Enlarge the initial field of a block while retaining the same arguments. -/
theorem Step.sup_left {K L : Base} {m : ℕ} {t : Fin m → ℂ} (s : Step K L t)
    (A : Base) : Step (A ⊔ K) (A ⊔ L) t where
  le := sup_le_sup_left s.le A
  mem i := (le_sup_right : L ≤ A ⊔ L) (s.mem i)
  kill D h ht :=
    kills_sup (fun x hx => h x ((le_sup_left : A ≤ A ⊔ K) hx))
      (s.kill D (fun x hx => h x ((le_sup_right : K ≤ A ⊔ K) hx)) ht)

theorem Built.sup {n : ℕ} {K L : Base} (h : Built n K) (g : Built n L) :
    Built n (K ⊔ L) := by
  induction g with
  | base => simpa using h
  | step _ hm s ih => exact .step ih hm (s.sup_left K)

theorem Built.le_tower {n : ℕ} {K : Base} (h : Built n K) : K ≤ tower n :=
  le_iSup (fun A : {L : Base // Built n L} => A.val) ⟨K, h⟩

theorem Built.mono {m n : ℕ} {K : Base} (h : Built m K) (hmn : m ≤ n) :
    Built n K := by
  induction h with
  | base => exact .base
  | step _ hm s ih => exact .step ih (lt_of_lt_of_le hm hmn) s

theorem tower_mono : Monotone tower := by
  intro m n h
  exact iSup_le fun K => (K.property.mono h).le_tower

private theorem directed_built (n : ℕ) :
    Directed (· ≤ ·) (fun K : {L : Base // Built n L} => K.val) :=
  fun K L => ⟨⟨_, K.property.sup L.property⟩, le_sup_left, le_sup_right⟩

theorem mem_tower {x : ℂ} {n : ℕ} : x ∈ tower n ↔ ∃ K : Base, Built n K ∧ x ∈ K := by
  let : Nonempty {K : Base // Built n K} := ⟨⟨⊥, .base⟩⟩
  rw [tower, mem_directed_iSup (directed_built n)]
  exact ⟨fun ⟨K, h⟩ => ⟨K, K.property, h⟩, fun ⟨K, g, h⟩ => ⟨⟨K, g⟩, h⟩⟩

theorem tower_rigid (n : ℕ) : Rigid (tower n) := by
  intro D hD x hx
  obtain ⟨K, h, hx⟩ := mem_tower.mp hx
  exact h.rigid D (fun y hy => hD y (h.le_tower hy)) x hx

theorem ai_tower {ι : Type} {z : ι → ℂ} {n : ℕ}
    (h : ∀ K : Base, Built n K → AlgebraicIndependent K z) :
    AlgebraicIndependent (tower n) z := by
  let : Nonempty {K : Base // Built n K} := ⟨⟨⊥, .base⟩⟩
  exact (ai_iSup (directed_built n)).mpr fun K => h K K.property

end ExpRel
