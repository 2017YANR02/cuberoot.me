//! Permutations in the 3x3 search are indexed by destination. Other puzzle
//! geometries may supply their inverse. Keep both directions allocation-free
//! for fixed boards, with no assumptions about centres or sticker count.
#[inline]
pub fn gather<T: Clone, I: Copy + Into<usize>>(state: &[T], sources: &[I]) -> Vec<T> {
    sources.iter().map(|&i| state[i.into()].clone()).collect()
}

#[inline]
pub fn fixed<T: Copy, I: Copy + Into<usize>, const N: usize>(
    state: &[T; N],
    sources: &[I; N],
) -> [T; N] {
    std::array::from_fn(|i| state[sources[i].into()])
}

#[inline]
pub fn scatter(state: &[u8], destinations: &[u16], out: &mut [u8]) {
    for (&value, &i) in state.iter().zip(destinations) {
        out[i as usize] = value;
    }
}

#[cfg(feature = "camera")]
mod camera;

#[cfg(feature = "camera")]
mod beam;
