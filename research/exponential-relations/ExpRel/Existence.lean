import Mathlib

/-! # Complex exponential cycles of every period

Assign each vertex a distinct inverse branch on the closed upper half-plane
of height two. The simultaneous inverse map contracts in the maximum norm.
This construction uses only complex analysis, independently of transcendence.
-/

namespace ExpRel

open Complex
open scoped Real NNReal

private theorem log_half {z w : ℂ} (hz : 2 ≤ z.im) (hw : 2 ≤ w.im) :
    dist (log z) (log w) ≤ 1 / 2 * dist z w := by
  have hconv : Convex ℝ {t : ℂ | 2 ≤ t.im} :=
    convex_halfSpace_ge imCLM.toLinearMap.isLinear 2
  rw [dist_eq_norm, dist_eq_norm]
  refine hconv.norm_image_sub_le_of_norm_hasDerivWithin_le (f' := fun t => t⁻¹) ?_ ?_ hw hz
  · intro t ht
    change 2 ≤ t.im at ht
    exact (hasDerivAt_log (mem_slitPlane_iff.mpr (.inr (by linarith)))).hasDerivWithinAt
  · intro t ht
    have h2 : 2 ≤ ‖t‖ := le_trans ht (im_le_norm t)
    rw [norm_inv, one_div, inv_le_inv₀ (by linarith) (by norm_num)]
    exact h2

private noncomputable def branch (m : ℕ) (z : ℂ) : ℂ :=
  log z + ((m + 1 : ℕ) : ℂ) * (2 * π * I)

private theorem branch_strip (m : ℕ) (z : ℂ) :
    (2 * (m : ℝ) + 1) * π < (branch m z).im ∧
      (branch m z).im ≤ (2 * (m : ℝ) + 3) * π := by
  simp [branch]
  constructor <;> linarith [neg_pi_lt_log_im z, log_im_le_pi z]

private theorem strip_separation {m k : ℕ} (h : m < k) :
    (2 * (m : ℝ) + 3) * π ≤ (2 * (k : ℝ) + 1) * π := by
  have hmk : (m : ℝ) + 1 ≤ k := by exact_mod_cast h
  exact mul_le_mul_of_nonneg_right (by linarith) Real.pi_pos.le

/-- Any prescribed finite endofunction is realized by the complex exponential,
with the coordinates in prescribed pairwise disjoint strips. -/
theorem exists_exp_graph {ι : Type} [Fintype ι] (f : ι → ι) (label : ι → ℕ)
    (hl : Function.Injective label) :
    ∃ z : ι → ℂ, Function.Injective z ∧ (∀ i, exp (z i) = z (f i)) ∧
      ∀ i, (2 * (label i : ℝ) + 1) * π < (z i).im ∧
        (z i).im ≤ (2 * (label i : ℝ) + 3) * π := by
  let S := {z : ι → ℂ | ∀ i, 2 ≤ (z i).im}
  let F := fun (z : ι → ℂ) (i : ι) => branch (label i) (z (f i))
  have hc : IsClosed S := by
    simp only [S, Set.ofPred_forall]
    exact isClosed_iInter fun i => isClosed_le continuous_const
      (continuous_im.comp (continuous_apply i))
  have hs : Set.MapsTo F S S := by
    intro z _ i
    refine le_trans ?_ (branch_strip (label i) (z (f i))).1.le
    have h : 0 ≤ (label i : ℝ) * π := by positivity
    linarith [Real.pi_gt_three]
  have hF : ContractingWith (1 / 2 : ℝ≥0) (hs.restrict F S S) := by
    refine ⟨by norm_num, LipschitzWith.of_dist_le_mul ?_⟩
    intro z w
    change dist (F z.val) (F w.val) ≤ ↑(1 / 2 : ℝ≥0) * dist z.val w.val
    rw [NNReal.coe_div, NNReal.coe_one, NNReal.coe_ofNat]
    refine (dist_pi_le_iff (by positivity)).mpr fun i => ?_
    dsimp only [F, branch]
    rw [dist_add_right]
    exact (log_half (z.property (f i)) (w.property (f i))).trans
      (mul_le_mul_of_nonneg_left (dist_le_pi_dist _ _ _) (by norm_num))
  have h0 : (fun _ : ι => (2 : ℂ) * I) ∈ S := by simp [S]
  obtain ⟨z, hz, hfix, _⟩ := ContractingWith.exists_fixedPoint' hc.isComplete hs hF h0
    (edist_ne_top _ _)
  have hbranch (i) : z i = branch (label i) (z (f i)) := congrFun hfix.symm i
  have hstrip (i) : (2 * (label i : ℝ) + 1) * π < (z i).im ∧
      (z i).im ≤ (2 * (label i : ℝ) + 3) * π := by
    rw [hbranch i]
    exact branch_strip _ _
  have hlt (i j : ι) (hij : label i < label j) : (z i).im < (z j).im :=
    ((hstrip i).2.trans (strip_separation hij)).trans_lt (hstrip j).1
  refine ⟨z, ?_, ?_, hstrip⟩
  · intro i j heq
    rcases lt_trichotomy (label i) (label j) with h | h | h
    · exact ((hlt i j h).ne (congrArg im heq)).elim
    · exact hl h
    · exact ((hlt j i h).ne (congrArg im heq.symm)).elim
  · intro i
    have hn : z (f i) ≠ 0 := by
      intro h
      have h2 := hz (f i)
      norm_num [h] at h2
    rw [hbranch i, branch, exp_add, exp_log hn, exp_nat_mul_two_pi_mul_I, mul_one]

/-- A cycle with exactly `n` distinct entries, for each positive period `n`. -/
theorem exists_exact_cycle (n : ℕ) [NeZero n] :
    ∃ z : Fin n → ℂ, Function.Injective z ∧ ∀ i, exp (z i) = z (finRotate n i) := by
  obtain ⟨z, hi, he, _⟩ := exists_exp_graph (finRotate n) Fin.val Fin.val_injective
  exact ⟨z, hi, he⟩

end ExpRel
