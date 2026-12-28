import ExpRel.Matching

/-! # Exclusivity for exponential cycles

We work at the first loss of independence. The supplying cycle need
not be generic over the field reached so far. In the height case even
a repeated or inactive interior coordinate is allowed.
-/

namespace ExpRel
open ExponentMap

variable {n m : ℕ} {K L : Base} {z : Fin n → ℂ} {t : Fin m → ℂ}

private theorem match_next (h : Monomial K z (shift (finRotate n)))
    (g : Monomial K t (shift (finRotate m))) (A : Realization) (hK : Rigid K)
    (ht : velocities K z = ⊤) {i : Fin n} {j : Fin m} (hij : Linked (z i) (t j)) :
    z i = t j ∧ Linked (z (finRotate n i)) (t (finRotate m j)) := by
  let a := finRotate n i
  let b := finRotate m j
  obtain ⟨D, hd, hone, hzero⟩ := (h.pair g).indicator A hK (.inl a)
    (active_left t (top_active ht a))
  have e : D (z a) / z a / z i = D (t b) / t b / t j := h.row g A hK hij D hd
  have e1 : D (z a) / z a = 1 := hone (.inl a) (.refl _)
  rw [e1] at e
  have hn : Linked (z a) (t b) := by
    intro D'
    by_contra hn
    have e0 : D (t b) / t b = 0 := hzero (.inr b) (fun he => hn (he D'))
    rw [e0, zero_div] at e
    exact div_ne_zero one_ne_zero (h.nz i) e
  have e2 : D (t b) / t b = 1 := hone (.inr b) hn
  rw [e2, one_div, one_div, inv_inj] at e
  exact ⟨e, hn⟩

/-- Equality as cyclically ordered tuples, up to the choice of starting point. -/
theorem cycle_exclusive (h : Monomial K z (shift (finRotate n)))
    (g : Monomial K t (shift (finRotate m))) (A : Realization) (hK : Rigid K)
    (hs : Step K L t) (ht : velocities K z = ⊤) (hb : velocities L z = ⊥)
    (hn : 0 < n) (hi : Function.Injective t) :
    n = m ∧ ∃ e : Fin n ≃ Fin m, (∀ i, z i = t (e i)) ∧
      ∀ i, e (finRotate n i) = finRotate m (e i) := by
  choose f hf using h.matching g A hK hs ht hb
  have eq (i) := (match_next h g A hK ht (hf i)).1
  have inj : Function.Injective f := by
    intro i j hij
    exact top_unlinked ht h.nz (.of_equal ((eq i).trans (by rw [hij, ← eq j])))
  have step (i) : f (finRotate n i) = finRotate m (f i) := by
    have e := (match_next h g A hK ht (hf i)).2
    exact hi ((eq _).symm.trans (match_next h g A hK ht e).1)
  have surj : Function.Surjective f := by
    intro j
    by_contra hnone
    have he : ∀ k, ¬ (∃ i, f i = finRotate m k) → ¬ (∃ i, f i = k) := by
      rintro k hk ⟨i, rfl⟩
      exact hk ⟨_, step i⟩
    let i : Fin n := ⟨0, hn⟩
    exact cycle_propagate (p := fun k => ¬ ∃ i, f i = k) he j hnone (f i) ⟨i, rfl⟩
  let e := Equiv.ofBijective f ⟨inj, surj⟩
  exact ⟨by simpa using Fintype.card_congr e, e, eq, step⟩

variable [NeZero m]

/-- On a supplying height block every target successor would have to be
linked to its one anchor. This is impossible for two independent points. -/
theorem exclude_height (h : Monomial K z (shift (finRotate n)))
    (g : Monomial K t (heightMap m)) (A : Realization) (hK : Rigid K)
    (hs : Step K L t) (ht : velocities K z = ⊤) (hb : velocities L z = ⊥)
    (hn : 2 ≤ n) : False := by
  choose f hf using h.matching g A hK hs ht hb
  let i₀ : Fin n := ⟨0, by omega⟩
  let i₁ : Fin n := ⟨1, hn⟩
  have ha := height_anchor g A hK (f i₀) ((hf i₀).active (top_active ht i₀) (h.nz i₀))
  obtain ⟨D, hd, hone, hzero⟩ := (g.pair h).indicator A hK (.inl 0) (active_left z ha)
  have e0 : D (t 0) / t 0 = 1 := hone (.inl 0) (.refl _)
  have forced (i : Fin n) : Linked (t 0) (z (finRotate n i)) := by
    let j := f i
    let b := finRotate m j
    have rule (E : Der) (he : Kills E K) :
        E (z (finRotate n i)) / z (finRotate n i) / z i =
          ((if b = 0 then 0 else E (t b) / t b) - E (t 0) / t 0) / t j :=
      h.row g A hK (hf i) E he
    by_contra hfail
    have ez : D (z (finRotate n i)) / z (finRotate n i) = 0 := hzero (.inr _) hfail
    have e := rule D hd
    rw [ez, zero_div, e0] at e
    have e1 := sub_eq_zero.mp ((div_eq_zero_iff.mp e.symm).resolve_right (g.nz j))
    split at e1
    · exact zero_ne_one e1
    next hb' =>
      have link : Linked (t 0) (t b) := by
        by_contra hbad
        have eq : D (t b) / t b = 0 := hzero (.inl b) hbad
        exact zero_ne_one (eq.symm.trans e1)
      obtain ⟨v, hv, hvn⟩ := top_active ht (finRotate n i)
      obtain ⟨E, he, hv'⟩ := mem_velocities.mp hv
      have e' := rule E he
      rw [ite_eq_right hb', link E, sub_self, zero_div, hv'] at e'
      exact div_ne_zero (div_ne_zero hvn (h.nz _)) (h.nz _) e'
  have e := top_unlinked ht h.nz ((forced i₀).symm.trans (forced i₁))
  exact Nat.zero_ne_one (congrArg Fin.val ((finRotate n).injective e))

end ExpRel
