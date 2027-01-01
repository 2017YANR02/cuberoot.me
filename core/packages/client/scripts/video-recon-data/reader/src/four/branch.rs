//! Once the reverse beam reaches the opening, reuse its common suffix and
//! compare independent pickup hypotheses on the remaining frames.
use super::{require, Opening, Planner};
use crate::projection::{fmt_float, Anchor};

impl Planner<'_> {
    fn opening_mode(&mut self, mode: i32, rest: i32) -> Result<(), String> {
        let plan = &mut self.ctx.progress;
        let opening = &mut self.ctx.opening;
        *opening = Opening {
            active: true,
            rest,
            conservative: mode == 8,
            width: if mode == 8 { 0.98 } else { 1. },
            ..Opening::default()
        };
        self.field.loss = 0.27;
        self.field.expo = 1.35;
        if mode == 0 {
            return Ok(());
        }
        self.settings.pickup = true;
        let (angle, hold, fall) = match mode {
            1 => (4.5, 0.6, 1.7),
            2 => {
                opening.orientation = 2.05;
                opening.inner = 5.;
                opening.dynamic_scale = 0.58;
                (2.2, 0.6, 1.7)
            }
            3 => {
                opening.wide = 0.42;
                opening.inner = 4.;
                (8.2, 1.4, 0.4)
            }
            4 => {
                opening.inner = 3.;
                opening.dynamic_scale = 0.72;
                self.field.loss = 0.43;
                self.field.expo = 0.45;
                self.contour.strength = 0.68;
                (3.2, 1.65, 0.7)
            }
            5 => {
                opening.inner = 7.5;
                opening.wide = 0.12;
                opening.orientation = 2.18;
                (2.7, 1.23, 0.)
            }
            6 => {
                opening.wide = 1.2;
                opening.inner = 3.8;
                self.contour.strength = 2.6;
                self.field.loss = 0.36;
                self.field.expo = 0.5;
                (5.2, 1.75, 1.7)
            }
            7 => {
                opening.wide = 0.6;
                opening.inner = 4.5;
                opening.dynamic_scale = 0.52;
                self.field.loss = 0.25;
                self.field.expo = 1.7;
                self.contour.strength = 0.3;
                (4.75, 1.6, 1.7)
            }
            8 => {
                // Deliberate wide turns can resemble hidden single slices.
                opening.wide = 0.4;
                opening.inner = 3.;
                opening.dynamic_scale = 0.14;
                self.field.loss = 0.25;
                self.field.expo = 0.8;
                self.contour.strength = 1.22;
                (5.8, 2.2, 2.)
            }
            _ => return Err("invalid mode".into()),
        };
        self.settings.angle = angle;
        self.settings.base = hold;
        plan.fall = fall;
        plan.slip = 1.25;
        plan.cross_weight = 0.3;
        plan.weight = 0.025;
        if opening.conservative {
            plan.cross_weight = 0.5;
            self.settings.rapid = 2.45;
            self.settings.fixed = 14.;
            self.ctx.pace_factor = 0.7;
            plan.gain = 0.55;
            plan.slip = 3.6;
        }
        Ok(())
    }

    pub(super) fn branch(&mut self, a: Anchor, dest: &str, config: &str) -> Result<(), String> {
        require(
            self.settings.rev && self.settings.limit > a.i,
            "Opening requires an entire reverse run",
        )?;
        self.start(a);
        let mut hits = 0;
        for i in (0..a.i).rev() {
            self.extend(i)?;
            hits = if Opening::begins(self.history.last().unwrap(), &self.ctx) {
                hits + 1
            } else {
                0
            };
            if hits >= 5 {
                break;
            }
        }
        let checkpoint = self.history.len();
        let start_at = self.history.last().unwrap().i - 1;
        let original = self.settings;
        let original_plan = self.ctx.progress.clone();
        let hull = self.contour.strength;
        let speed = self.ctx.pace_factor;
        let rest = Opening::estimate_rest(self.m);
        std::fs::write(format!("{dest}.pickup"), format!("{rest} {start_at}\n"))
            .map_err(|e| e.to_string())?;
        eprintln!("Opening detected at {start_at} hold {rest}");
        let modes: Vec<i32> = config
            .split_whitespace()
            .map_while(|x| x.parse().ok())
            .collect();
        require((1..=9).contains(&modes.len()), "Invalid opening hypotheses")?;
        let mut saved = Vec::new();
        let mut winning = -1e9;
        let mut winner = -1;
        for mode in modes {
            self.settings = original;
            self.ctx.progress.clone_from(&original_plan);
            self.contour.strength = hull;
            self.ctx.pace_factor = speed;
            self.opening_mode(mode, rest)?;
            for i in (0..=start_at).rev() {
                self.extend(i)?;
            }
            self.settings.pickup = false;
            self.write(&format!("{dest}-b{mode}"), 0)?;
            let (mut sum, mut weight) = (0., 0.0_f32);
            let mut k = 0;
            for beam in self.history[checkpoint..].iter().rev() {
                let t = &beam.nodes[k];
                k = t.from as usize;
                let w = if beam.i <= rest.max(1) { 3. } else { 1. };
                sum += w * (t.fit - if t.action != 0 { 0.04 } else { 0. });
                weight += w;
            }
            let score = sum / weight.max(1.);
            eprintln!("BRANCH {mode} rank {}", fmt_float(score));
            if score > winning {
                winning = score;
                saved = self.history.split_off(checkpoint);
                winner = mode;
            } else {
                self.history.truncate(checkpoint);
            }
        }
        require(winner >= 0, "No opening hypothesis")?;
        self.history.append(&mut saved);
        eprintln!("WINNER {winner} score {}", fmt_float(winning));
        self.settings = original;
        Ok(())
    }
}
