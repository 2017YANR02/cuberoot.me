import ExpRel.Matching

/-! # Full rank of an active height block

The logarithmic height law and activity of all rows already rule out
links between distinct coordinates. No information about the constants
in the exponential equations is needed.
-/

namespace ExpRel

variable {n : ℕ} [NeZero n] {K : Base} {z : Fin n → ℂ}

/-- A link between active rows must propagate to their successors, and
cannot pair a nonterminal row with the terminal one. -/
private theorem linked_successor (h : Monomial K z (heightMap n)) (A : Realization)
    (hK : Rigid K) (ha : ∀ i, Active (velocities K z) i) {i j : Fin n}
    (e : Linked (z i) (z j)) (hi : finRotate n i ≠ 0) :
    finRotate n j ≠ 0 ∧ Linked (z (finRotate n i)) (z (finRotate n j)) := by
  -- A successor in the anchor class would annihilate the whole transformed row.
  have sep : ¬ Linked (z (finRotate n i)) (z 0) := by
    intro link
    obtain ⟨v, hv, hn⟩ := ha i
    obtain ⟨u, hu, rfl⟩ := h.backward A hK v hv
    obtain ⟨E, _, he⟩ := mem_velocities.mp hu
    have eq := link E
    rw [he, he] at eq
    exact hn (by rw [heightMap_apply, ite_eq_right hi, eq, sub_self])
  -- The successor indicator gives 1 in row i and must give a nonzero entry in row j.
  obtain ⟨D, hd, hone, hzero⟩ := h.indicator A hK (finRotate n i) (ha _)
  have er := h.row h A hK e D hd
  rw [heightMap_apply, heightMap_apply, ite_eq_right hi, hone _ (.refl _),
    hzero 0 sep, sub_zero, sub_zero] at er
  have hn := div_ne_zero one_ne_zero (h.nz i)
  have hj : finRotate n j ≠ 0 := by
    intro hj
    rw [ite_eq_left hj, zero_div] at er
    exact hn er
  refine ⟨hj, ?_⟩
  intro E
  by_contra hbad
  rw [ite_eq_right hj, hzero _ (fun link => hbad (link E)), zero_div] at er
  exact hn er

/-- If every coordinate of a height block is active, its velocity space is full. -/
theorem full_of_active_height (h : Monomial K z (heightMap n)) (A : Realization)
    (hK : Rigid K) (ha : ∀ i, Active (velocities K z) i) : velocities K z = ⊤ := by
  let p := fun i => ∀ j, Linked (z i) (z j) → i = j
  obtain ⟨k, hk⟩ := (finRotate n).surjective 0
  have last : p k := by
    intro j e
    by_cases hj : finRotate n j = 0
    · exact (finRotate n).injective (hk.trans hj.symm)
    exact ((linked_successor h A hK ha e.symm hj).1 hk).elim
  have back (i : Fin n) (ih : p (finRotate n i)) : p i := by
    by_cases hi : finRotate n i = 0
    · exact (finRotate n).injective (hk.trans hi.symm) ▸ last
    intro j e
    exact (finRotate n).injective (ih _ (linked_successor h A hK ha e hi).2)
  apply top_of_separates _ ha
  intro i j hij
  have sep : ¬ Linked (z i) (z j) := fun e => hij (cycle_propagate back k last i j e)
  obtain ⟨D, hd⟩ := not_forall.mp sep
  exact ⟨_, hd, h.diagonal A hK D⟩

end ExpRel
