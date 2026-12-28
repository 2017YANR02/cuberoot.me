#!/bin/zsh
set -euo pipefail
lake env lean -DautoImplicit=false -DwarningAsError=true ExpRel.lean
lake env lean -DautoImplicit=false -DwarningAsError=true ExpRel/PaperAudit.lean
lake env lean -DautoImplicit=false -DwarningAsError=true ExpRel/AxiomAudit.lean
lake env leanchecker -v ExpRel.RealCycles
lake env leanchecker -v ExpRel.Decomposition
lake env leanchecker -v ExpRel.HeightWidth
lake env leanchecker -v ExpRel.RealHeights
lake env leanchecker -v ExpRel.Counterexample
