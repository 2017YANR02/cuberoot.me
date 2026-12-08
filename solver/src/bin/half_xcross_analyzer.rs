//! Standard cross plus n full F2L slots and one further corner or edge.
use cube_solver::block222_solver::ROTS6;
use cube_solver::cube_common::Move;
use cube_solver::executor::{run_analyzer_app, SolverWrapper};
use cube_solver::xcross_solver::XCrossSolver;
use std::sync::OnceLock;

struct HalfXCross;
static SOLVER: OnceLock<XCrossSolver> = OnceLock::new();

impl SolverWrapper for HalfXCross {
    fn global_init() {
        SOLVER.get_or_init(|| XCrossSolver::new(false));
    }

    fn get_csv_header() -> String {
        let mut header = String::from("id");
        for full in 0..4 {
            for suffix in ["z0", "z2", "z3", "z1", "x3", "x1"] {
                header.push_str(&format!(",xc{full}_5_{suffix}"));
            }
        }
        header
    }

    fn solve(alg: &[Move], id: &str) -> String {
        let solver = SOLVER.get().unwrap();
        let mut row = id.to_owned();
        for full in 0..4 {
            for rot in ROTS6 {
                let distance = solver.half_solutions(alg, rot, full, 0, 1, |_| {});
                row.push_str(&format!(",{distance}"));
            }
        }
        row
    }
}

fn main() {
    run_analyzer_app::<HalfXCross>("_half_xcross");
}
