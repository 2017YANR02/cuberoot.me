import Mathlib

/-! # Integer data of an all-real cycle of a complex exponential

The common rational scale for ratios of absolute values is p / q.
The integral labels a are primitive. Their differences generate g ℤ.
The labels k count the intervening steps of size g, starting at zero.
-/

namespace ExpRel

structure RealGrid (n : ℕ) [NeZero n] where
  a : Fin n → ℤ
  k : Fin n → ℕ
  lo : Fin n
  hi : Fin n
  g : ℕ
  N : ℕ
  p : ℕ
  q : ℕ
  hg : 0 < g
  hp : 0 < p
  hq : 0 < q
  cop : Nat.Coprime p q
  pq : p ≠ q
  inj : Function.Injective a
  nz : ∀ i, a i ≠ 0
  neg : a lo < 0
  pos : 0 < a hi
  start : k lo = 0
  stop : k hi = N
  leN : ∀ i, k i ≤ N
  lab : ∀ i, a i = a lo + (g : ℤ) * (k i : ℤ)
  prim : (1 : ℤ) ∈ Submodule.span ℤ (Set.range a)
  steps : (1 : ℤ) ∈ Submodule.span ℤ (Set.range (fun i => (k i : ℤ)))
  rule : ∀ i, a (finRotate n i) * (q : ℤ) ^ k i = a (finRotate n lo) * (-(p : ℤ)) ^ k i
  sign : ∀ i, a (finRotate n i) < 0 ↔ Odd (a i)

end ExpRel
