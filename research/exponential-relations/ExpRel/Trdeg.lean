import ExpRel.Basic

namespace ExpRel

/-- An independent tuple of length n generates a field of transcendence degree n. -/
theorem trdeg_tuple {n : ℕ} {K : Base} {z : Fin n → ℂ} (hz : AlgebraicIndependent K z) :
    Algebra.trdeg K (IntermediateField.adjoin K (Set.range z)) = (n : Cardinal) :=
  (IntermediateField.trdeg_adjoin_of_ai hz).trans (Cardinal.mk_fin n)

end ExpRel
