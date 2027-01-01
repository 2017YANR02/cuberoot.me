//! Higher visual scores rank first in all four-layer tracking passes.
use crate::sort::{rank_all, rank_top};

pub(super) fn order_by<T>(items: &mut [T], score: impl Fn(&T) -> f32) {
    rank_all(items, |a, b| score(a) > score(b));
}

pub(super) fn partial_sort<T>(items: &mut [T], top: usize, score: impl Fn(&T) -> f32) {
    rank_top(items, top, |a, b| score(a) > score(b));
}
