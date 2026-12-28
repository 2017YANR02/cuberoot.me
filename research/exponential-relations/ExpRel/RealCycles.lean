import ExpRel.RealOrder
import ExpRel.RealLabels
import ExpRel.RealSign
import ExpRel.GridSpacing
import ExpRel.GridRatio
import ExpRel.GridMagnitude
import ExpRel.GridCongruence
import ExpRel.GridSmall
import ExpRel.GridTwo
import ExpRel.GridThree
import ExpRel.RealThree

/-! # Classification of all-real exponential cycles of exact period at least three

Only the orbit d, -2d, 4d, with 16d³ = 1 and exp(bd) = -2d, survives.
This part uses only Mathlib. The logarithm parameter is arbitrary.
-/

namespace ExpRel

variable {n : ℕ} {b : ℂ} {x : Fin n → ℝ}

theorem grid_of_real [NeZero n] (hn : 3 ≤ n) (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) :
    ∃ (d : ℝ) (G : RealGrid n), 0 < d ∧ ∀ i, x i = d * (G.a i : ℝ) := by
  obtain ⟨hb, hx, ⟨ip, hxp⟩, ⟨im, hxm⟩⟩ := real_mixed hn hi eq
  obtain ⟨d, a, hd, ha, hp⟩ := real_labels hb hx eq
  have hd' : (d : ℂ) ≠ 0 := Complex.ofReal_ne_zero.mpr hd.ne'
  have inj : Function.Injective a := fun i j e => hi (by rw [ha i, ha j, e])
  have nz (i) : a i ≠ 0 := fun e => hx i (by rw [ha, e, Int.cast_zero, mul_zero])
  rw [ha] at hxp hxm
  have ap : ∃ i, 0 < a i := ⟨ip, by exact_mod_cast pos_of_mul_pos_right hxp hd.le⟩
  have am : ∃ i, a i < 0 := ⟨im, by exact_mod_cast neg_of_mul_neg_right hxm hd.le⟩
  have law (i) : Complex.exp (b * (d : ℂ) * (a i : ℂ)) = (d : ℂ) * (a (finRotate n i) : ℂ) := by
    simpa only [ha, Complex.ofReal_mul, Complex.ofReal_intCast, mul_assoc] using eq i
  obtain ⟨l, u, g, N, k, hg, hl, hu, hstart, hstop, hle, hlab, hsteps⟩ :=
    grid_spacing ap am
  let z := Complex.exp (b * d * (g : ℂ))
  have geo (i) : (a (finRotate n i) : ℂ) = (a (finRotate n l) : ℂ) * z ^ k i := by
    apply mul_left_cancel₀ hd'
    rw [← mul_assoc, ← law, ← law]
    dsimp only [z]
    rw [← Complex.exp_nat_mul, ← Complex.exp_add]
    apply congrArg Complex.exp
    rw [hlab i, Int.cast_add, Int.cast_mul, Int.cast_natCast, Int.cast_natCast]
    ring
  obtain ⟨p, q, hpos, hq, cop, pq, rule⟩ :=
    grid_ratio l (Complex.exp_ne_zero _) (Int.cast_ne_zero.mpr (nz _)) hsteps geo
      hstart ap am inj hn
  exact ⟨d, ⟨a, k, l, u, g, N, p, q, hg, hpos, hq, cop, pq, inj, nz,
      hl, hu, hstart, hstop, hle, hlab, hp, hsteps, rule, real_sign hd hp am law⟩, hd, ha⟩

theorem classify_real_cycle (hn : 3 ≤ n) (hi : Function.Injective x)
    (eq : ∀ i, Complex.exp (b * (x i : ℂ)) = (x (finRotate n i) : ℂ)) :
    n = 3 ∧ ∃ (d : ℝ) (i : Fin n), 0 < d ∧ 16*d^3 = 1 ∧
      Complex.exp (b * (d : ℂ)) = -2 * (d : ℂ) ∧
      x i = d ∧ x (finRotate n i) = -2*d ∧ x (finRotate n (finRotate n i)) = 4*d := by
  let : NeZero n := ⟨by omega⟩
  obtain ⟨d, G, hd, ha⟩ := grid_of_real hn hi eq
  rcases G.small hn G.divides G.magnitude with ⟨hN, hg, hpq⟩ | ⟨hN, hg, hpq⟩
  · obtain ⟨hn3, i, h1, h2, h4⟩ := G.two hn G.magnitude hN hg hpq
    have e1 : x i = d := by rw [ha, h1]; norm_num
    have e2 : x (finRotate n i) = -2*d := by rw [ha, h2]; push_cast; ring
    have e4 : x (finRotate n (finRotate n i)) = 4*d := by rw [ha, h4]; push_cast; ring
    have h : Complex.exp (b * (d : ℂ)) = -2 * (d : ℂ) := by
      simpa only [e1, e2, Complex.ofReal_mul, Complex.ofReal_neg, Complex.ofReal_ofNat] using eq i
    refine ⟨hn3, d, i, hd, real_three_cube hd h ?_, h, e1, e2, e4⟩
    simpa only [e2, e4, Complex.ofReal_mul, Complex.ofReal_neg, Complex.ofReal_ofNat]
      using eq (finRotate n i)
  · exact (G.no_three hn G.magnitude hN hg hpq).elim

end ExpRel
