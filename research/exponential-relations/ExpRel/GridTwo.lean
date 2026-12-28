import ExpRel.RealGrid

/-! # The length-two grid of exponent labels

A grid with three labels and spacing three has span six. The sign rule
rejects one of the two possible endpoint pairs. For the other pair, only
one orientation of the geometric progression avoids a fixed point.
-/

namespace ExpRel

theorem RealGrid.two {n : ℕ} [NeZero n] (G : RealGrid n) (hn : 3 ≤ n)
    (mag : ∀ i, (G.a (finRotate n i)).natAbs = G.p ^ G.k i * G.q ^ (G.N - G.k i))
    (hN : G.N = 2) (hg : G.g = 3)
    (hpq : (G.p = 1 ∧ G.q = 2) ∨ (G.p = 2 ∧ G.q = 1)) :
    n = 3 ∧ ∃ i, G.a i = 1 ∧ G.a (finRotate n i) = -2 ∧
      G.a (finRotate n (finRotate n i)) = 4 := by
  have hk (i) : G.k i ≤ 2 := (G.leN i).trans hN.le
  have lab (i) : G.a i = G.a G.lo + 3 * (G.k i : ℤ) := by
    simpa only [hg, Nat.cast_ofNat] using G.lab i
  -- Distinct coordinates require distinct labels.
  have hcard : n ≤ 3 := by
    let f : Fin n → Fin 3 := fun i => ⟨G.k i, Nat.lt_succ_of_le (hk i)⟩
    have inj : Function.Injective f := by
      intro i j he
      have h : G.k i = G.k j := congrArg Fin.val he
      apply G.inj
      rw [lab i, lab j, h]
    simpa only [Fintype.card_fin] using Fintype.card_le_of_injective f inj
  refine ⟨le_antisymm hcard hn, ?_⟩
  have possible (i : Fin n) :
      (G.a i).natAbs = 1 ∨ (G.a i).natAbs = 2 ∨ (G.a i).natAbs = 4 := by
    obtain ⟨j, rfl⟩ := (finRotate n).surjective i
    rw [mag, hN]
    have hj := hk j
    rcases hpq with ⟨hp, hq⟩ | ⟨hp, hq⟩ <;>
      rw [hp, hq] <;> interval_cases G.k j <;> norm_num
  have endpoints : (G.a G.lo = -4 ∧ G.a G.hi = 2) ∨ (G.a G.lo = -2 ∧ G.a G.hi = 4) := by
    have h := lab G.hi
    rw [G.stop, hN] at h
    have hl := possible G.lo
    have hu := possible G.hi
    omega
  have lo_pos : 0 < G.a (finRotate n G.lo) := by
    have hne := G.nz (finRotate n G.lo)
    by_contra h
    obtain ⟨k, he⟩ := (G.sign G.lo).mp (by omega)
    omega
  have hi_pos : 0 < G.a (finRotate n G.hi) := by
    have hne := G.nz (finRotate n G.hi)
    by_contra h
    obtain ⟨k, he⟩ := (G.sign G.hi).mp (by omega)
    omega
  have ml := congrArg (fun k : ℕ => (k : ℤ)) (mag G.lo)
  have mh := congrArg (fun k : ℕ => (k : ℤ)) (mag G.hi)
  rw [Int.natAbs_of_nonneg lo_pos.le, G.start, hN] at ml
  rw [Int.natAbs_of_nonneg hi_pos.le, G.stop, hN] at mh
  -- The even endpoints have positive successors. One of them must be 4.
  have hfour : G.a (finRotate n G.lo) = 4 ∨ G.a (finRotate n G.hi) = 4 := by
    rcases hpq with ⟨hp, hq⟩ | ⟨hp, hq⟩
    · exact .inl (ml.trans (by norm_num [hp, hq]))
    · exact .inr (mh.trans (by norm_num [hp, hq]))
  have bound (i) : G.a i ≤ G.a G.lo + 6 := by
    rw [lab i]
    have h := hk i
    omega
  have hlo : G.a G.lo = -2 := by
    have h := bound (finRotate n G.lo)
    have h' := bound (finRotate n G.hi)
    omega
  have hhi : G.a G.hi = 4 := by omega
  have hnonfix : G.a (finRotate n G.hi) ≠ 4 := by
    intro h
    have he := G.inj (h.trans hhi.symm)
    rw [finRotate_apply] at he
    have h1 : (1 : Fin n) = 0 := add_left_cancel (he.trans (add_zero G.hi).symm)
    have hv := congrArg Fin.val h1
    rw [Fin.val_one', Nat.mod_eq_of_lt (show 1 < n by omega), Fin.val_zero] at hv
    omega
  have h1 : G.a (finRotate n G.hi) = 1 := by
    rcases hpq with ⟨hp, hq⟩ | ⟨hp, hq⟩
    · exact mh.trans (by norm_num [hp, hq])
    · exact (hnonfix (mh.trans (by norm_num [hp, hq]))).elim
  let i := finRotate n G.hi
  have hneg : G.a (finRotate n i) < 0 := (G.sign i).mpr ⟨0, by simpa [i] using h1⟩
  have h2 : G.a (finRotate n i) = -2 := by
    have h := lab (finRotate n i)
    omega
  refine ⟨i, h1, h2, ?_⟩
  rw [G.inj (h2.trans hlo.symm)]
  exact hfour.resolve_right hnonfix

end ExpRel
