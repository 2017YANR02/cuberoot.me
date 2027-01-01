//! Generic inverse algorithms constrain only the suffix of a solve. Their
//! orientation and any restriction on the top colour come from the pixels.
use super::{next, require};
use crate::projection::Geometry;
use std::{env, fs};

#[derive(Default)]
pub(super) struct Node {
    pub next: Vec<(usize, i32)>,
    pub terminal: bool,
    pub depth: i32,
}

impl Node {
    pub fn child(&self, action: usize) -> i32 {
        self.next.iter().find(|e| e.0 == action).map_or(-1, |e| e.1)
    }
}

pub(super) struct Lattice {
    pub up: i32,
    pub nodes: Vec<Node>,
    pub words: Vec<Vec<usize>>,
    roots: Vec<i32>,
}

impl Default for Lattice {
    fn default() -> Self {
        Self {
            up: -1,
            nodes: vec![],
            words: vec![],
            roots: vec![],
        }
    }
}

impl Lattice {
    pub fn active(&self, id: i32) -> bool {
        id >= 0 && !self.nodes[id as usize].terminal
    }

    pub fn interval(&self, id: i32) -> bool {
        id > 0 && self.nodes[id as usize].depth == 0
    }

    pub fn advance(&self, id: i32) -> i32 {
        if id < 0 || !self.nodes[id as usize].terminal {
            return id;
        }
        self.roots
            .iter()
            .copied()
            .find(|&root| root > id)
            .unwrap_or(id)
    }

    pub fn extend(&mut self, parent: i32, action: usize) -> i32 {
        let id = self.nodes.len() as i32;
        let node = &mut self.nodes[parent as usize];
        let child = node.child(action);
        if child >= 0 {
            return child;
        }
        node.next.push((action, id));
        let depth = node.depth + 1;
        self.nodes.push(Node {
            depth,
            ..Node::default()
        });
        id
    }

    pub fn read(&mut self, g: &Geometry, file: &str, reverse: bool) -> Result<(), String> {
        let input = fs::read_to_string(file).map_err(|_| "Missing generic algorithm list")?;
        let mut mapped = [[0; 82]; 24];
        let mut u = [0; 4];
        for m in &g.moves {
            match m.name.as_str() {
                "U" => u[1] = m.id,
                "U'" => u[2] = m.id,
                "U2" => u[3] = m.id,
                _ => {}
            }
            for (row, rotation) in mapped.iter_mut().zip(&g.rotations) {
                let mut image = [0; 96];
                for i in 0..96 {
                    image[rotation.to[i] as usize] = rotation.to[m.to[i] as usize];
                }
                row[m.id] = g
                    .moves
                    .iter()
                    .rfind(|candidate| candidate.to == image)
                    .ok_or("Cannot orient generic algorithm")?
                    .id;
            }
        }

        let program = if reverse {
            env::var("PHASES").unwrap_or_else(|_| {
                let mut stages = if env::var_os("PLLONLY").is_some() {
                    "pll"
                } else {
                    "any"
                }
                .to_owned();
                if env::var_os("NOOLL").is_none() {
                    stages.push_str(",oll");
                }
                stages
            })
        } else {
            "any".to_owned()
        };
        require(
            !program.is_empty() && !program.ends_with(','),
            "Empty final algorithm",
        )?;
        for kind in program.split(',') {
            require(
                self.roots.len() < 6 && !kind.is_empty(),
                "Invalid stage count",
            )?;
            let root = self.nodes.len() as i32;
            self.roots.push(root);
            self.nodes.push(Node::default());
            if reverse {
                eprintln!("inverse stage {kind} at {root}");
            }
            let mut tokens = input.split_ascii_whitespace().peekable();
            while let Some(group) = tokens.next() {
                let n: usize = next(&mut tokens, "Invalid generic algorithm length")?;
                require((1..=32).contains(&n), "Invalid generic algorithm length")?;
                let mut seq = [0; 32];
                for id in &mut seq[..n] {
                    *id = next(&mut tokens, "Invalid generic move")?;
                    require((1..82).contains(id), "Invalid generic move")?;
                }
                // A separator after the last move distinguishes a complete
                // catalogue from a transfer truncated in the middle of an ID.
                require(
                    tokens.peek().is_some() || input.ends_with(char::is_whitespace),
                    "Invalid generic move",
                )?;
                require(
                    matches!(group, "pll" | "parity" | "oll"),
                    "Unknown generic group",
                )?;
                let selected = match kind {
                    "any" => group != "oll",
                    "parity" => group == "parity" && n <= 10,
                    "full" => group == "parity",
                    _ => kind == group,
                };
                if !selected {
                    continue;
                }
                for (row, rotation) in mapped.iter().zip(&g.rotations) {
                    if reverse && self.up >= 0 && i32::from(rotation.to[0] / 16) != self.up {
                        continue;
                    }
                    for adjust in u {
                        let mut cur = root;
                        let moves = (adjust != 0)
                            .then_some(adjust)
                            .into_iter()
                            .chain(seq[..n].iter().copied())
                            .map(|a| row[a]);
                        for action in moves.clone() {
                            cur = self.extend(cur, action);
                        }
                        if !self.nodes[cur as usize].terminal {
                            self.words.push(moves.collect());
                            self.nodes[cur as usize].terminal = true;
                        }
                    }
                }
                require(self.nodes.len() < 1_000_000, "Algorithm limit exceeded")?;
            }
            if reverse && self.nodes[root as usize].next.is_empty() {
                return Err("Empty inverse phase".into());
            }
        }
        require(self.nodes.len() > 1, "No generic algorithms")?;
        eprintln!("nodes {}", self.nodes.len());
        Ok(())
    }
}
