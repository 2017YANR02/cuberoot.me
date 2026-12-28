import ExpRel.RealGrid

/-! # Bounding a primitive grid by its endpoint magnitudes

Write u and v for the larger and smaller of p and q. One magnitude is
u^N and every magnitude is at least v^N. As both signs occur, their
sum is at most the width Ng of the grid.
-/

namespace ExpRel

private theorem large_grid_power {u N : ℕ} (hu : 2 ≤ u) (hn : 4 ≤ N) :
    N * (2 * u) ≤ u ^ N := by
  induction N, hn using Nat.le_induction with
  | base =>
    calc
      4 * (2 * u) = 2 ^ 3 * u := by ring
      _ ≤ u ^ 3 * u := Nat.mul_le_mul_right _ (Nat.pow_le_pow_left hu 3)
      _ = u ^ 4 := (pow_succ u 3).symm
  | succ k hk ih =>
    have h : k + 1 ≤ k * u := le_trans (by omega : k + 1 ≤ k * 2) (Nat.mul_le_mul_left k hu)
    calc
      (k + 1) * (2 * u) ≤ k * u * (2 * u) := Nat.mul_le_mul_right _ h
      _ = k * (2 * u) * u := by ring
      _ ≤ u ^ k * u := Nat.mul_le_mul_right _ ih
      _ = u ^ (k + 1) := (pow_succ u k).symm

private theorem grid_parameters {u v N g : ℕ} (hv : 1 ≤ v) (hu : v < u)
    (hn : 2 ≤ N) (hg : g ≤ u + v) (hw : u ^ N + v ^ N ≤ N * g) :
    (N = 2 ∨ N = 3) ∧ u = 2 ∧ v = 1 ∧ g = 3 := by
  have hu2 : 2 ≤ u := by omega
  have hlt : u ^ N < N * (2 * u) :=
    (le_trans (Nat.le_add_right _ _) hw).trans_lt
      (Nat.mul_lt_mul_of_pos_left (by omega) (by omega))
  have hN : N = 2 ∨ N = 3 := by
    have : ¬ 4 ≤ N := fun h => hlt.not_ge (large_grid_power hu2 h)
    omega
  have eu : u = 2 := by
    by_contra hne
    have hu3 : 3 ≤ u := by omega
    rcases hN with rfl | rfl
    · nlinarith [Nat.mul_le_mul_left u hu3, Nat.mul_le_mul_left v hv]
    · nlinarith [Nat.mul_le_mul_left u (Nat.pow_le_pow_left hu3 2)]
  have ev : v = 1 := by omega
  refine ⟨hN, eu, ev, ?_⟩
  rw [eu, ev] at hw
  rcases hN with rfl | rfl <;> norm_num at hw <;> omega

theorem RealGrid.small {n : ℕ} [NeZero n] (G : RealGrid n) (hn : 3 ≤ n)
    (hd : G.g ∣ G.p + G.q)
    (mag : ∀ i, (G.a (finRotate n i)).natAbs = G.p ^ G.k i * G.q ^ (G.N - G.k i)) :
    G.N = 2 ∧ G.g = 3 ∧ ((G.p = 1 ∧ G.q = 2) ∨ (G.p = 2 ∧ G.q = 1)) ∨
    G.N = 3 ∧ G.g = 3 ∧ ((G.p = 1 ∧ G.q = 2) ∨ (G.p = 2 ∧ G.q = 1)) := by
  have hN : 2 ≤ G.N := by
    let f : Fin n → Fin (G.N + 1) := fun i => ⟨G.k i, Nat.lt_succ_of_le (G.leN i)⟩
    have hi : Function.Injective f := by
      intro i j e
      have he : G.k i = G.k j := congrArg Fin.val e
      exact G.inj (by rw [G.lab i, G.lab j, he])
    have hc := Fintype.card_le_of_injective f hi
    rw [Fintype.card_fin, Fintype.card_fin] at hc
    omega
  let v := min G.p G.q
  have low (j : Fin n) : v ^ G.N ≤ (G.a j).natAbs := by
    obtain ⟨i, rfl⟩ := (finRotate n).surjective j
    rw [mag]
    calc
      v ^ G.N = v ^ G.k i * v ^ (G.N - G.k i) := by
        rw [← pow_add, Nat.add_sub_of_le (G.leN i)]
      _ ≤ _ := Nat.mul_le_mul (Nat.pow_le_pow_left (min_le_left _ _) _)
        (Nat.pow_le_pow_left (min_le_right _ _) _)
  have width (i : Fin n) : (G.a i).natAbs + v ^ G.N ≤ G.N * G.g := by
    have hi := G.lab G.hi
    rw [G.stop, mul_comm, ← Nat.cast_mul] at hi
    have hle := Nat.mul_le_mul_right G.g (G.leN i)
    have e := G.lab i
    rw [mul_comm, ← Nat.cast_mul] at e
    have hp := G.pos
    have hm := G.neg
    have hl := low G.lo
    have hh := low G.hi
    omega
  have hp := G.hp
  have hq := G.hq
  have hg := Nat.le_of_dvd (by omega : 0 < G.p + G.q) hd
  have bounds : (G.N = 2 ∨ G.N = 3) ∧ G.g = 3 ∧
      ((G.p = 1 ∧ G.q = 2) ∨ (G.p = 2 ∧ G.q = 1)) := by
    rcases lt_or_gt_of_ne G.pq with e | e
    · have hw := width (finRotate n G.lo)
      simp only [mag, G.start, pow_zero, Nat.sub_zero, one_mul, v, min_eq_left e.le] at hw
      obtain ⟨a, b, c, d⟩ := grid_parameters hp e hN (by rwa [add_comm]) hw
      exact ⟨a, d, .inl ⟨c, b⟩⟩
    · have hw := width (finRotate n G.hi)
      simp only [mag, G.stop, Nat.sub_self, pow_zero, mul_one, v, min_eq_right e.le] at hw
      obtain ⟨a, b, c, d⟩ := grid_parameters hq e hN hg hw
      exact ⟨a, d, .inr ⟨b, c⟩⟩
  exact or_and_right.mp bounds

end ExpRel
