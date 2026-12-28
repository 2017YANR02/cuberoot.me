import ExpRel.Matching

/-! # The initial active part of a height block

Stop immediately before the first coordinate fixed by all derivations over
the base. Its logarithmic velocity is zero, exactly the boundary term for
the shorter height block.
-/

namespace ExpRel

variable {m : ℕ} [NeZero m] {K : Base} {t : Fin m → ℂ}

private theorem prefix_rotate_val {n : ℕ} [NeZero n] (i : Fin n) :
    (finRotate n i).val = (i.val + 1) % n := by
  rw [finRotate_apply, Fin.val_add, Fin.val_one', Nat.add_mod_mod]

private theorem prefix_law {n : ℕ} [NeZero n] (g : Monomial K t (heightMap m))
    (hle : n ≤ m) (stop : ∀ h : n < m, ¬ Active (velocities K t) ⟨n, h⟩) :
    Monomial K (fun i : Fin n => t (Fin.castLE hle i)) (heightMap n) := by
  refine ⟨fun i => g.nz _, fun D hd => ?_⟩
  funext i
  let a := Fin.castLE hle
  have hr : (finRotate m (a i)).val = (i.val + 1) % m := prefix_rotate_val (a i)
  have hz : a 0 = 0 := Fin.ext rfl
  change D (Complex.exp (t (a i))) / Complex.exp (t (a i)) =
    (heightMap n).B (fun j => D (t (a j)) / t (a j)) i
  have eq := congrFun (g.law D hd) (a i)
  rw [eq, heightMap_apply, heightMap_apply, hz]
  by_cases hi : i.val + 1 < n
  · have hs : (finRotate n i).val = i.val + 1 :=
      (prefix_rotate_val i).trans (Nat.mod_eq_of_lt hi)
    have hr' := hr.trans (Nat.mod_eq_of_lt (lt_of_lt_of_le hi hle))
    have hm : finRotate m (a i) ≠ 0 := Fin.ne_of_val_ne (by rw [hr', Fin.val_zero]; omega)
    have hn : finRotate n i ≠ 0 := Fin.ne_of_val_ne (by rw [hs, Fin.val_zero]; omega)
    have hnext : finRotate m (a i) = a (finRotate n i) := Fin.ext (hr'.trans hs.symm)
    rw [ite_eq_right hm, ite_eq_right hn, hnext]
  · have he : i.val + 1 = n := by omega
    have hn : finRotate n i = 0 := Fin.ext (by rw [prefix_rotate_val, he, Nat.mod_self, Fin.val_zero])
    rw [ite_eq_left hn]
    rw [he] at hr
    rcases hle.eq_or_lt with h | h
    · have hm : finRotate m (a i) = 0 := Fin.ext (hr.trans (by rw [h, Nat.mod_self, Fin.val_zero]))
      rw [ite_eq_left hm]
    · have hm : finRotate m (a i) = ⟨n, h⟩ := Fin.ext (hr.trans (Nat.mod_eq_of_lt h))
      have hfix : D (t ⟨n, h⟩) = 0 := by
        by_contra hne
        exact stop h ⟨D ∘ t, ⟨D, hd, fun _ => rfl⟩, hne⟩
      rw [hm, hfix, zero_div, ite_self]

/-- A moving anchor determines a nonempty active prefix, itself a height block. -/
theorem active_prefix (g : Monomial K t (heightMap m)) (ha : Active (velocities K t) 0) :
    ∃ (n : ℕ) (_nz : NeZero n) (hle : n ≤ m),
      let z := fun i : Fin n => t (Fin.castLE hle i)
      Monomial K z (@heightMap n _nz) ∧ ∀ i, Active (velocities K z) i := by
  classical
  -- The index m is the stopping index when every coordinate moves.
  let P (k : ℕ) := ∀ h : k < m, ¬ Active (velocities K t) ⟨k, h⟩
  have hm : P m := fun h => (lt_irrefl m h).elim
  have hp : ∃ k, P k := ⟨m, hm⟩
  let n := Nat.find hp
  have hs : P n := Nat.find_spec hp
  have hle : n ≤ m := Nat.find_min' hp hm
  have nz : NeZero n := ⟨fun he => by
    rw [he] at hs
    exact hs (NeZero.pos m) ha⟩
  refine ⟨n, nz, hle, prefix_law g hle hs, fun i => ?_⟩
  have hai : Active (velocities K t) (Fin.castLE hle i) := by
    by_contra hin
    apply Nat.find_min hp i.isLt
    exact fun _ => hin
  obtain ⟨v, hv, hne⟩ := hai
  obtain ⟨D, hd, hD⟩ := mem_velocities.mp hv
  exact ⟨fun j => v (Fin.castLE hle j), ⟨D, hd, fun j => hD _⟩, hne⟩

end ExpRel
