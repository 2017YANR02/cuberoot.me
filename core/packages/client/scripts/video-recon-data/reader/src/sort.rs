//! Match the order of equal candidates produced by the original Apple libc++
//! readers. Several passes retain only the first observation for a pose or
//! cube state, so even a stable sort can change the next frame's search.

/// Sort records using the reader's strict ordering on both native and WASM.
pub fn rank_all<T>(items: &mut [T], lt: impl Fn(&T, &T) -> bool) {
    let len = items.len();
    if len > 1 {
        introsort(items, 0, len, true, 2 * len.ilog2(), &lt);
    }
}

fn introsort<T>(
    items: &mut [T],
    mut start: usize,
    mut end: usize,
    mut leftmost: bool,
    mut depth: u32,
    lt: &impl Fn(&T, &T) -> bool,
) {
    while end - start >= 24 {
        if depth == 0 {
            rank_top(&mut items[start..end], end - start, lt);
            return;
        }
        depth -= 1;
        choose_pivot(&mut items[start..end], lt);

        // If the previous pivot has the same key, group all remaining ties
        // first. This entire group is already in its final position.
        if !leftmost && !lt(&items[start - 1], &items[start]) {
            let (ties, _) = partition(&mut items[start..end], |x, pivot| !lt(pivot, x));
            start += ties + 1;
            continue;
        }

        let (offset, swapped) = partition(&mut items[start..end], lt);
        let middle = start + offset;
        if !swapped {
            // For nearly sorted input the partial insertion passes can
            // finish either half. Their mutations also affect subsequent ties.
            let left_done = insert(&mut items[start..middle], 8, lt);
            let right_done = insert(&mut items[middle + 1..end], 8, lt);
            match (left_done, right_done) {
                (true, true) => return,
                (true, false) => {
                    start = middle + 1;
                    continue;
                }
                (false, true) => {
                    end = middle;
                    continue;
                }
                (false, false) => {}
            }
        }
        introsort(items, start, middle, leftmost, depth, lt);
        start = middle + 1;
        leftmost = false;
    }
    insert(&mut items[start..end], usize::MAX, lt);
}

// Count displaced records after the initial sorted triple, regardless of
// how far each moved. Exceeding the budget leaves a sorted prefix.
fn insert<T>(items: &mut [T], mut budget: usize, lt: &impl Fn(&T, &T) -> bool) -> bool {
    for i in 1..items.len() {
        let mut at = i;
        while at > 0 && lt(&items[i], &items[at - 1]) {
            at -= 1;
        }
        if at != i {
            items[at..=i].rotate_right(1);
            if i >= 3 {
                budget -= 1;
                if budget == 0 {
                    return i + 1 == items.len();
                }
            }
        }
    }
    true
}

// Order the sampled positions stably within each triple. Their permutation
// matters too, as the complete records stay in the partition.
fn choose_pivot<T>(items: &mut [T], lt: &impl Fn(&T, &T) -> bool) {
    let mid = items.len() / 2;
    let last = items.len() - 1;
    let mut triple = |a: usize, b: usize, c: usize| {
        for (x, y) in [(a, b), (b, c), (a, b)] {
            if lt(&items[y], &items[x]) {
                items.swap(x, y);
            }
        }
    };
    if last < 128 {
        triple(mid, 0, last);
    } else {
        // Tukey's ninther.
        triple(0, mid, last);
        triple(1, mid - 1, last - 1);
        triple(2, mid + 1, last - 2);
        triple(mid - 1, mid, mid + 1);
        items.swap(0, mid);
    }
}

// Put the first record between the two groups, pairing misplaced records
// from opposite ends. The boolean excludes the final pivot placement.
fn partition<T>(items: &mut [T], left: impl Fn(&T, &T) -> bool) -> (usize, bool) {
    let (pivot, rest) = items.split_first_mut().unwrap();
    let mut lo = 0;
    let mut hi = rest.len();
    let mut swapped = false;
    loop {
        while lo < hi && left(&rest[lo], pivot) {
            lo += 1;
        }
        while lo < hi && !left(&rest[hi - 1], pivot) {
            hi -= 1;
        }
        if lo == hi {
            break;
        }
        hi -= 1;
        rest.swap(lo, hi);
        lo += 1;
        swapped = true;
    }
    items.swap(0, lo);
    (lo, swapped)
}

/// Order the first `top` records, retaining the best candidates in a heap
/// whose root is the weakest. As in the reader, `top` is at most the length.
pub fn rank_top<T>(items: &mut [T], top: usize, lt: impl Fn(&T, &T) -> bool) {
    if top == 0 {
        return;
    }
    let (heap, remaining) = items.split_at_mut(top);
    for parent in (0..top / 2).rev() {
        sink(heap, parent, &lt);
    }
    for item in remaining {
        if lt(item, &heap[0]) {
            std::mem::swap(item, &mut heap[0]);
            sink(heap, 0, &lt);
        }
    }

    // Floyd's extraction descends through the full heap before placing
    // the last record in the vacancy. An equal replacement stays at its leaf.
    for last in (1..top).rev() {
        let mut pos = 0;
        while let Some(child) = weaker_child(&heap[..=last], pos, &lt) {
            heap.swap(pos, child);
            pos = child;
        }
        if pos == last {
            continue;
        }
        heap.swap(pos, last);
        while pos > 0 {
            let parent = (pos - 1) / 2;
            if !lt(&heap[parent], &heap[pos]) {
                break;
            }
            heap.swap(parent, pos);
            pos = parent;
        }
    }
}

// Equal siblings favour the left child. Equal parents sink during heap
// construction and replacement, in contrast with the extraction pass.
fn weaker_child<T>(heap: &[T], parent: usize, lt: &impl Fn(&T, &T) -> bool) -> Option<usize> {
    if parent >= heap.len() / 2 {
        return None;
    }
    let left = 2 * parent + 1;
    let right = left + 1;
    let use_right = right < heap.len() && lt(&heap[left], &heap[right]);
    Some(if use_right { right } else { left })
}

fn sink<T>(heap: &mut [T], mut pos: usize, lt: &impl Fn(&T, &T) -> bool) {
    while let Some(child) = weaker_child(heap, pos, lt) {
        if lt(&heap[child], &heap[pos]) {
            break;
        }
        heap.swap(pos, child);
        pos = child;
    }
}
