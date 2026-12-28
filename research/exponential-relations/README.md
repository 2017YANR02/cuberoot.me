# Exponential relations over towers

Research draft v1, 26 December 2026.

This directory contains the Lean development and paper for numerical
exponential cycles, height blocks, and the real-cycle classification.

## Main files

- `paper/main.tex` is the authoritative manuscript source.
- `paper/paper.pdf` is the generated PDF.
- `ExpRel.lean` exports the elementary and conditional results.
- `ExpRel/AlgebraicCycles.lean` gives the higher-cycle consequence over an
  algebraic exponential base.
- `ExpRel/RationalCycles.lean` answers Garycki F30 v2.0, Open problem 17.
- `ExpRel/RealCycles.lean` classifies all-real cycles of period at least three.
- `ExpRel/Decomposition.lean` gives the intrinsic height-block decomposition.
- `ExpRel/Germs.lean` records the direct algebraic consequence of the cited
  germ lemmas.
- `ExpRel/PaperAudit.lean` checks the paper-facing declarations.
- `ExpRel/AxiomAudit.lean` records the kernel axiom audit.

## Arithmetic input

The elementary files prove their conclusions with an explicit parameter
`ExpRel.Realization`.

The parameter is the OpenAI discrepancy theorem in the published Schanuel
development. `OpenAIInput.lean` is the separate one-line adapter
`ExpRel.openAI_realization`.

It imports the upstream OpenAI module and is kept separate so that the
elementary development can be compiled without rebuilding the upstream
dependency. The staged `OAI/` directory is a source snapshot at commit
`d8a83e95f2784780115951f4e26343f0de305676`, with its Apache 2.0 license.

## Reproduce the local checks

From this directory, with Lean 4.34.1 and the locked mathlib manifest

```sh
lake env lean -DautoImplicit=false -DwarningAsError=true ExpRel.lean
lake env lean -DautoImplicit=false -DwarningAsError=true ExpRel/PaperAudit.lean
lake env lean -DautoImplicit=false -DwarningAsError=true ExpRel/AxiomAudit.lean
lake env leanchecker -v ExpRel.RealCycles
lake env leanchecker -v ExpRel.Decomposition
```

`OpenAIInput.lean` additionally needs the upstream OAI modules built. The
paper-facing files themselves use only the explicit `Realization` parameter.

## Status

The OpenAI theorem is treated as an input as requested. The new statements
and their Lean proofs are conditional where that input is needed. The real
cycle classification and the rational higher-cycle exclusion use Mathlib
alone. Literature checks were performed on 26 December 2026. Priority is
not claimed, and the manuscript is an AI-assisted research draft awaiting
human review.

## Reading the height result

Theorem 1.2 uses Theorem 4.3. See `ExpRel/RealHeights.lean` for
`exists_real_height` and `real_heights`, `ExpRel/HeightWidth.lean`
for `height_width`, and `ExpRel/Counterexample.lean` for the two
independent coordinates at height three. Width counts exponential
arguments per step under Definition 2.3.

The source archive includes the required OAI sources with their license.
For a fresh checkout of the repository, first run
`python3 prepare.py /path/to/openai-math` with the revision specified above
and copy the upstream LICENSE into OAI/. Skip this step for the ZIP.
From a clean source directory, install the pinned toolchain via elan,
run `lake exe cache get`, then `lake build ExpRel` before using the checks
above. The separate OpenAI adapter is outside this target.

The site edition is generated in the CubeRoot checkout with
`python3 render.py` using Tectonic, LaTeXML and Python 3.11+.
The paper can also be compiled independently with `tectonic paper/main.tex`.
